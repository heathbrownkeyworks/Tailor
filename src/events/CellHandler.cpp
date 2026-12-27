#include "events/CellHandler.h"
#include "DelayedTask.h"
#include "api/ModOverrides.h"
#include "api/SituationRules.h"
#include "compat/SceneCompat.h"
#include "events/DressAuditPolicy.h"
#include "events/SituationHandler.h"
#include "outfit/Children.h"
#include "outfit/OutfitAssignments.h"
#include "outfit/OutfitManager.h"
#include "outfit/OutfitStore.h"
#include "wig/WigAssignments.h"
#include "wig/WigManager.h"

#include <atomic>
#include <chrono>
#include <exception>
#include <memory>
#include <mutex>
#include <optional>
#include <unordered_set>
#include <utility>

namespace
{
    constexpr int32_t kWigMaxRetries = 30;
    constexpr int32_t kWigRetryDelayMs = 16;

    // Outfit retries must wait real time. SKSE AddTask calls made from inside
    // another task can drain in the same frame, so recursive task-only retries
    // can give up before the actor's 3D has a chance to finish loading.
    constexpr int32_t kOutfitMaxRetries  = 200;
    constexpr int32_t kOutfitRetryDelayMs = 100;
    constexpr int32_t kSceneRetryDelayMs = 500;

    // Stagger outfit re-equips to avoid overwhelming SKEE's body morph pipeline.
    // Without this, all followers entering a cell get SetDefaultOutfit in the same
    // frame, which can exceed skee64.ini uBodyMorphMemoryLimit and CTD.
    constexpr int32_t kStaggerMs        = 50;   // ms between each actor's re-equip
    constexpr int64_t kStaggerResetMs   = 2000;  // reset counter after 2s of inactivity

    std::atomic<int32_t> sStaggerIndex{0};
    std::atomic<int64_t> sLastStaggerTimeMs{0};
    std::atomic<bool> sLoadingMenuOpen{false};
    std::atomic<int64_t> sLastLoadingCloseMs{0};
    std::atomic<int32_t> sPostLoadStaggerIndex{0};
    std::atomic<std::uint64_t> sOutfitTaskGeneration{1};
    std::mutex sPendingOutfitMutex;
    std::unordered_set<std::uint32_t> sPendingOutfitHandles;
    std::unordered_set<std::uint32_t> sPendingWigHandles;

    int64_t NowSteadyMs()
    {
        return std::chrono::duration_cast<std::chrono::milliseconds>(
            std::chrono::steady_clock::now().time_since_epoch()).count();
    }

    void FinishOutfitTask(RE::ActorHandle actorHandle, std::uint64_t generation)
    {
        std::lock_guard lock(sPendingOutfitMutex);
        if (generation != sOutfitTaskGeneration.load()) {
            return;
        }
        sPendingOutfitHandles.erase(actorHandle.native_handle());
    }

    void FinishWigTask(RE::ActorHandle actorHandle, std::uint64_t generation)
    {
        std::lock_guard lock(sPendingOutfitMutex);
        if (generation != sOutfitTaskGeneration.load()) {
            return;
        }
        sPendingWigHandles.erase(actorHandle.native_handle());
    }

    bool HasPendingOutfitTask(RE::ActorHandle actorHandle)
    {
        std::lock_guard lock(sPendingOutfitMutex);
        return sPendingOutfitHandles.contains(actorHandle.native_handle());
    }

    bool IsUnsafeRestoreMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && (
            ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME));
    }

    struct PendingHandleGuard
    {
        RE::ActorHandle handle;
        std::uint64_t generation{0};
        bool isWig;
        std::atomic_bool active{false};

        PendingHandleGuard(RE::ActorHandle a_handle, bool a_isWig)
            : handle(a_handle), isWig(a_isWig)
        {}

        ~PendingHandleGuard()
        {
            if (!active.load(std::memory_order_acquire)) {
                return;
            }
            try {
                if (isWig) {
                    FinishWigTask(handle, generation);
                } else {
                    FinishOutfitTask(handle, generation);
                }
            } catch (...) {
            }
        }
    };

    void DispatchCellTask(int32_t delayMs, std::function<void()> task)
    {
        if (delayMs > 0) {
            Tailor::Delayed::AddTask(std::chrono::milliseconds(delayMs), std::move(task));
            return;
        }

        auto* taskInterface = SKSE::GetTaskInterface();
        if (!taskInterface) {
            return;
        }
        try {
            taskInterface->AddTask([task = std::move(task)]() mutable {
                try {
                    if (task) task();
                } catch (const std::exception& e) {
                    logger::error("CellHandler: uncaught exception in task: {}", e.what());
                } catch (...) {
                    logger::error("CellHandler: unknown exception in task");
                }
            });
        } catch (const std::exception& e) {
            logger::error("CellHandler: failed to queue task: {}", e.what());
        } catch (...) {
            logger::error("CellHandler: unknown error queueing task");
        }
    }

    std::optional<int32_t> PostLoadSettleDelayMs(int32_t extraOffsetMs = 0)
    {
        auto* ui = RE::UI::GetSingleton();
        const bool loadingOpen = ui ? ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) : sLoadingMenuOpen.load();
        if (loadingOpen) {
            return kOutfitRetryDelayMs;
        }

        const auto closeMs = sLastLoadingCloseMs.load();
        const auto settleMs = static_cast<int64_t>(Tailor::Situations::kArrivalSettle.count());
        if (closeMs > 0) {
            const auto elapsedSinceLoadMs = NowSteadyMs() - closeMs;
            if (elapsedSinceLoadMs >= 0 && elapsedSinceLoadMs < settleMs - 16) {
                const auto remainingMs = static_cast<int32_t>(settleMs - elapsedSinceLoadMs);
                const auto staggerMs = sPostLoadStaggerIndex.fetch_add(1) * kStaggerMs;
                return remainingMs + staggerMs + extraOffsetMs;
            }
        }
        return std::nullopt;
    }

    // Extra delay for NFF-managed followers. NFF's outfit switching
    // uses utility.Wait(0.3-0.5s) between SetOutfit calls.
    constexpr int32_t kNFFExtraDelayMs = 500;

    // Delay offset for wig re-equip so outfit changes settle first.
    constexpr int32_t kWigInitialDelayMs = 80;

    // --- Outfit Re-Equip ---

    void DeferOutfitReEquip(
        RE::ActorHandle actorHandle,
        int32_t attempt,
        int32_t delayMs,
        std::uint64_t generation,
        bool waitForPostLoadSettle,
        std::shared_ptr<PendingHandleGuard> guard);

    bool DoOutfitReEquip(RE::Actor* actor, int32_t attempt)
    {
        // An NPC in an open editor is redressed by the editor when it closes.
        if (OutfitManager::GetSingleton().IsCreateSessionActor(actor)) return true;
        // Tailor never dresses a child; one an earlier build dressed gets their own outfit and hair back.
        if (Tailor::Children::Skip(actor)) return true;

        auto& assignments = OutfitAssignments::GetSingleton();
        auto actorId = actor->GetFormID();

        // A mod's override dresses them, managed or not: the situation flow asks it first.
        if (ModOverrides::GetSingleton().Contains(actorId)) {
            SituationHandler::GetSingleton()->ApplyForSituation(actor);
            return true;
        }
        // So do a mod's per-NPC situation rules.
        if (SituationRules::GetSingleton().HasActorRules(actorId)) {
            SituationHandler::GetSingleton()->ApplyForSituation(actor);
            return true;
        }

        // Her last outfit was deleted. A new assignment since then supersedes
        // this, and clears the mark itself.
        if (assignments.IsRestoreDefaultPending(actorId)) {
            if (!OutfitManager::GetSingleton().RestoreOriginalOutfit(actor, true)) return false;
            assignments.ClearRestoreDefaultPending(actorId);
            assignments.Save();
            SituationHandler::GetSingleton()->ClearOutfitOverrides(actorId);
            OutfitManager::NotifyOutfitChanged(actor);
            logger::info("CellHandler: returned {} to the Default Outfit after her last outfit was deleted (attempt {})",
                actor->GetDisplayFullName(), attempt);
            return true;
        }

        // A mod's override let her go when its outfit was deleted, and Tailor keeps no outfit of hers: her own
        // outfit comes back, retried until it does. An outfit given to her since supersedes this.
        if (OutfitManager::GetSingleton().IsReturningToOwnOutfit(actorId)) {
            if (!assignments.HasAssignment(actorId)) {
                if (!OutfitManager::GetSingleton().RestoreOriginalOutfit(actor, true)) return false;
                OutfitManager::GetSingleton().ForgetReturnToOwnOutfit(actorId);
                OutfitManager::NotifyOutfitChanged(actor);
                logger::info("CellHandler: gave {} her own outfit back after her override's outfit was deleted (attempt {})",
                    actor->GetDisplayFullName(), attempt);
                return true;
            }
            OutfitManager::GetSingleton().ForgetReturnToOwnOutfit(actorId);
        }

        // A mod's situation rules dressed her and Tailor still owes her own outfit (the rules' dressed mark, saved with
        // the game), and Tailor keeps no outfit of hers: the situation flow, which the mark lets in, gives it back where
        // no rule answers. In a ruled faction, the poll decides instead: it scans first, so a faction rule that still
        // dresses her isn't undone, and it lets her settle.
        if (SituationRules::GetSingleton().IsDressed(actorId) && !assignments.HasAssignment(actorId)) {
            auto* situations = SituationHandler::GetSingleton();
            if (!situations->InRuledFaction(actor)) situations->ApplyForSituation(actor);
            return true;
        }

        if (assignments.HasAnySituation(actorId)) {
            SituationHandler::GetSingleton()->ApplyForSituation(actor);
            logger::info("CellHandler: requested situational outfit evaluation on {} (attempt {})",
                actor->GetDisplayFullName(), attempt);
            return true;
        }

        int outfitId = assignments.GetOutfitId(actorId);
        if (outfitId <= 0) return true;

        auto* outfit = OutfitStore::GetSingleton().GetOutfitById(outfitId);
        if (!outfit) {
            logger::warn("CellHandler: outfit id {} not found for {}", outfitId, actor->GetDisplayFullName());
            return true;
        }

        // Still assigned, but tagged for the other sex: the Default Outfit until it fits again.
        if (!OutfitFits(outfit->sex, OutfitManager::GetNpcSex(actor))) {
            if (!OutfitManager::GetSingleton().RestoreOriginalOutfit(actor, true)) return false;
            OutfitManager::NotifyOutfitChanged(actor);
            logger::info("CellHandler: outfit '{}' does not fit {}; kept the Default Outfit (attempt {})",
                outfit->name, actor->GetDisplayFullName(), attempt);
            return true;
        }

        if (!OutfitManager::GetSingleton().ApplyCustomOutfit(actor, *outfit, true)) {
            return false;
        }
        logger::info("CellHandler: re-applied outfit '{}' on {} (attempt {})",
            outfit->name, actor->GetDisplayFullName(), attempt);
        return true;
    }

    void DeferOutfitReEquip(
        RE::ActorHandle actorHandle,
        int32_t attempt,
        int32_t delayMs,
        std::uint64_t generation,
        bool waitForPostLoadSettle,
        std::shared_ptr<PendingHandleGuard> guard)
    {
        auto schedule = [actorHandle, attempt, generation, waitForPostLoadSettle, guard = std::move(guard)]() mutable {
            if (generation != sOutfitTaskGeneration.load()) {
                guard->active.store(false, std::memory_order_release);
                return;
            }

            auto actorPtr = std::as_const(actorHandle).get();
            if (!actorPtr) {
                FinishOutfitTask(actorHandle, generation);
                guard->active.store(false, std::memory_order_release);
                return;
            }
            auto* actor = actorPtr.get();

            if (waitForPostLoadSettle) {
                if (const auto deferMs = PostLoadSettleDelayMs()) {
                    DeferOutfitReEquip(actorHandle, attempt, *deferMs, generation, true, std::move(guard));
                    return;
                }
            }

            if (IsUnsafeRestoreMenuOpen()) {
                DeferOutfitReEquip(
                    actorHandle, attempt, kSceneRetryDelayMs, generation, waitForPostLoadSettle, std::move(guard));
                return;
            }

            if (!actor->Is3DLoaded()) {
                if (attempt < kOutfitMaxRetries) {
                    DeferOutfitReEquip(
                        actorHandle, attempt + 1, kOutfitRetryDelayMs, generation, waitForPostLoadSettle, std::move(guard));
                } else {
                    logger::warn("CellHandler: gave up outfit re-equip on {} after {} attempts ({}ms delay)",
                        actor->GetDisplayFullName(), kOutfitMaxRetries, kOutfitRetryDelayMs);
                    FinishOutfitTask(actorHandle, generation);
                    guard->active.store(false, std::memory_order_release);
                }
                return;
            }

            if (!actor->IsDead() && !ModOverrides::GetSingleton().Contains(actor->GetFormID()) &&
                SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
                DeferOutfitReEquip(
                    actorHandle, attempt, kSceneRetryDelayMs, generation, waitForPostLoadSettle, std::move(guard));
                return;
            }

            auto& outfits = OutfitManager::GetSingleton();
            if ((outfits.IsCycling() && outfits.GetTarget() == actor) ||
                WigManager::GetSingleton().IsWigScreen(actor)) {
                DeferOutfitReEquip(
                    actorHandle, attempt, kSceneRetryDelayMs, generation, waitForPostLoadSettle, std::move(guard));
                return;
            }

            if (!DoOutfitReEquip(actor, attempt)) {
                if (attempt < kOutfitMaxRetries) {
                    DeferOutfitReEquip(
                        actorHandle, attempt + 1, kOutfitRetryDelayMs, generation, waitForPostLoadSettle, std::move(guard));
                } else {
                    logger::warn(
                        "CellHandler: OBody never reached a safe state for automatic outfit re-equip on {}",
                        actor->GetDisplayFullName());
                    FinishOutfitTask(actorHandle, generation);
                    guard->active.store(false, std::memory_order_release);
                }
                return;
            }

            FinishOutfitTask(actorHandle, generation);
            guard->active.store(false, std::memory_order_release);
        };

        DispatchCellTask(delayMs, std::move(schedule));
    }

    // --- Wig Re-Equip ---

    void DoWigReEquip(RE::Actor* actor, int32_t attempt)
    {
        // An NPC in an open editor is redressed by the editor when it closes.
        if (OutfitManager::GetSingleton().IsCreateSessionActor(actor)) return;
        if (!WigManager::GetSingleton().RestorePendingHeadwear(actor)) return;
        // Tailor never puts a wig on a child.
        if (Tailor::Children::Skip(actor)) return;
        auto actorId = actor->GetFormID();

        if (WigAssignments::GetSingleton().HasAnySituation(actorId)) {
            SituationHandler::GetSingleton()->ApplyForSituation(actor);
            logger::info("CellHandler: situational wig re-equip on {} (attempt {})",
                actor->GetDisplayFullName(), attempt);
        } else {
            auto state = WigAssignments::GetSingleton().GetState(actorId);
            if (!state) return;

            if (state->currentWig.formId != 0 && !state->currentWig.plugin.empty()) {
                if (WigManager::GetSingleton().EquipWig(actor, state->currentWig)) {
                    logger::info("CellHandler: reconciled wig '{}' with outfit on {} (attempt {})",
                        state->currentWig.name, actor->GetDisplayFullName(), attempt);
                }
            }
        }

        if (auto state = WigAssignments::GetSingleton().GetState(actorId); state && state->HasHairColor()) {
            auto handle = actor->GetHandle();
            auto r = static_cast<uint8_t>(state->hairColorR);
            auto g = static_cast<uint8_t>(state->hairColorG);
            auto b = static_cast<uint8_t>(state->hairColorB);
            WigManager::GetSingleton().ScheduleHairColorDefers(handle, r, g, b, {1, 5, 12});
        }

        WigManager::GetSingleton().ScheduleActorHairRetint(actor->GetHandle(), {1, 5, 12});
    }

    void DeferWigReEquip(
        RE::ActorHandle actorHandle,
        int32_t attempt,
        bool nffDelayed,
        std::uint64_t generation,
        int32_t delayMs,
        bool waitForPostLoadSettle,
        std::shared_ptr<PendingHandleGuard> guard)
    {
        auto schedule = [actorHandle, attempt, nffDelayed, generation, waitForPostLoadSettle, guard = std::move(guard)]() mutable {
            if (generation != sOutfitTaskGeneration.load()) {
                guard->active.store(false, std::memory_order_release);
                return;
            }

            auto actorPtr = std::as_const(actorHandle).get();
            if (!actorPtr) {
                FinishWigTask(actorHandle, generation);
                guard->active.store(false, std::memory_order_release);
                return;
            }
            auto* actor = actorPtr.get();

            if (waitForPostLoadSettle) {
                if (const auto deferMs = PostLoadSettleDelayMs(kWigInitialDelayMs)) {
                    DeferWigReEquip(actorHandle, attempt, nffDelayed, generation, *deferMs, true, std::move(guard));
                    return;
                }
            }

            if (IsUnsafeRestoreMenuOpen()) {
                DeferWigReEquip(
                    actorHandle, attempt, nffDelayed, generation, kSceneRetryDelayMs, waitForPostLoadSettle, std::move(guard));
                return;
            }

            if (HasPendingOutfitTask(actorHandle)) {
                const bool inScene = !actor->IsDead() &&
                    !ModOverrides::GetSingleton().Contains(actor->GetFormID()) &&
                    SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor);
                DeferWigReEquip(
                    actorHandle,
                    attempt,
                    nffDelayed,
                    generation,
                    inScene ? kSceneRetryDelayMs : kWigInitialDelayMs,
                    waitForPostLoadSettle,
                    std::move(guard));
                return;
            }

            if (!actor->Is3DLoaded()) {
                if (attempt < kWigMaxRetries) {
                    DeferWigReEquip(
                        actorHandle,
                        attempt + 1,
                        nffDelayed,
                        generation,
                        kWigRetryDelayMs,
                        waitForPostLoadSettle,
                        std::move(guard));
                } else {
                    logger::warn("CellHandler: gave up wig re-equip on {} after {} retries",
                        actor->GetDisplayFullName(), attempt);
                    FinishWigTask(actorHandle, generation);
                    guard->active.store(false, std::memory_order_release);
                }
                return;
            }

            if (!actor->IsDead() && !ModOverrides::GetSingleton().Contains(actor->GetFormID()) &&
                SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
                DeferWigReEquip(
                    actorHandle, attempt, nffDelayed, generation, kSceneRetryDelayMs, waitForPostLoadSettle, std::move(guard));
                return;
            }

            auto& outfits = OutfitManager::GetSingleton();
            if (WigManager::GetSingleton().IsWigScreen(actor) ||
                (outfits.IsCycling() && outfits.GetTarget() == actor)) {
                DeferWigReEquip(
                    actorHandle, attempt, nffDelayed, generation, kSceneRetryDelayMs, waitForPostLoadSettle, std::move(guard));
                return;
            }

            // For NFF-managed followers, add extra delay so NFF's outfit
            // switching finishes before we re-equip the wig.
            if (!nffDelayed && WigManager::GetSingleton().IsNFFManaged(actor)) {
                DeferWigReEquip(
                    actorHandle,
                    attempt,
                    true,
                    generation,
                    kNFFExtraDelayMs,
                    waitForPostLoadSettle,
                    std::move(guard));
                return;
            }

            DoWigReEquip(actor, attempt);
            FinishWigTask(actorHandle, generation);
            guard->active.store(false, std::memory_order_release);
        };

        // AddTask calls made from inside a running task drain in the same frame.
        // Use real time between retries so actor 3D and NFF outfit work can advance.
        DispatchCellTask(delayMs, std::move(schedule));
    }
}

void CellHandler::QueueWigReEquip(RE::ActorHandle actorHandle, int32_t delayMs, bool waitForPostLoadSettle)
{
    const auto actor = std::as_const(actorHandle).get();
    if (!actor || actor->IsPlayerRef()) return;
    const auto handle = actorHandle.native_handle();
    if (handle == 0) return;

    auto guard = std::make_shared<PendingHandleGuard>(actorHandle, true);
    std::uint64_t generation = 0;
    {
        std::lock_guard lock(sPendingOutfitMutex);
        if (!sPendingWigHandles.insert(handle).second) {
            return;
        }
        generation = sOutfitTaskGeneration.load();
        guard->generation = generation;
        guard->active.store(true, std::memory_order_release);
    }
    DeferWigReEquip(actorHandle, 0, false, generation, delayMs, waitForPostLoadSettle, std::move(guard));
}

CellHandler* CellHandler::GetSingleton()
{
    static CellHandler singleton;
    return &singleton;
}

void CellHandler::Register()
{
    auto* events = RE::ScriptEventSourceHolder::GetSingleton();
    if (events) {
        events->AddEventSink<RE::TESCellAttachDetachEvent>(GetSingleton());
        events->AddEventSink<RE::TESCellFullyLoadedEvent>(GetSingleton());
        logger::info("CellHandler registered for cell attach/detach/loaded events");
    }

    auto* ui = RE::UI::GetSingleton();
    if (ui) {
        ui->AddEventSink<RE::MenuOpenCloseEvent>(GetSingleton());
        sLoadingMenuOpen.store(ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME));
        logger::info("CellHandler registered for Loading Menu settle tracking");
    }
}

void CellHandler::QueueOutfitReEquip(RE::ActorHandle actorHandle, int32_t delayMs, bool waitForPostLoadSettle)
{
    const auto handle = actorHandle.native_handle();
    if (handle == 0) return;

    auto guard = std::make_shared<PendingHandleGuard>(actorHandle, false);
    std::uint64_t generation = 0;
    {
        std::lock_guard lock(sPendingOutfitMutex);
        if (!sPendingOutfitHandles.insert(handle).second) {
            return;
        }
        generation = sOutfitTaskGeneration.load();
        guard->generation = generation;
        guard->active.store(true, std::memory_order_release);
    }

    DeferOutfitReEquip(
        actorHandle,
        0,
        delayMs,
        generation,
        waitForPostLoadSettle,
        std::move(guard));
}

void CellHandler::InvalidatePendingOutfitTasks()
{
    {
        std::lock_guard lock(sPendingOutfitMutex);
        sOutfitTaskGeneration.fetch_add(1);
        sPendingOutfitHandles.clear();
        sPendingWigHandles.clear();
    }
    sStaggerIndex.store(0);
    sLastStaggerTimeMs.store(0);
    sPostLoadStaggerIndex.store(0);
    logger::info("CellHandler: invalidated pending outfit tasks for game load");
}

RE::BSEventNotifyControl CellHandler::ProcessEvent(
    const RE::TESCellAttachDetachEvent*                event,
    RE::BSTEventSource<RE::TESCellAttachDetachEvent>*)
{
    try {
        if (!event) {
            return RE::BSEventNotifyControl::kContinue;
        }

        auto ref = event->reference.get();
        if (!ref) return RE::BSEventNotifyControl::kContinue;

        auto* actor = ref->As<RE::Actor>();
        if (!actor || actor->IsPlayerRef()) {
            return RE::BSEventNotifyControl::kContinue;
        }

        if (!event->attached) {
            // Cell detach - process any deferred wig inventory removals.
            WigManager::GetSingleton().ProcessDeferredRemoval(actor);
            return RE::BSEventNotifyControl::kContinue;
        }

        // Cell attach - re-equip outfit if assigned (staggered to avoid SKEE morph memory burst)
        auto& outfitAssignments = OutfitAssignments::GetSingleton();
        auto actorId = actor->GetFormID();
        const auto settleMs = static_cast<int32_t>(Tailor::Situations::kArrivalSettle.count());
        bool outfitQueued = false;
        int32_t outfitDelayMs = 0;
        if (outfitAssignments.HasAssignment(actorId) || outfitAssignments.HasAnySituation(actorId) ||
            outfitAssignments.IsRestoreDefaultPending(actorId) || ModOverrides::GetSingleton().Contains(actorId) ||
            SituationRules::GetSingleton().HasActorRules(actorId) || SituationRules::GetSingleton().IsDressed(actorId) ||
            OutfitManager::GetSingleton().IsReturningToOwnOutfit(actorId)) {
            // Auto-reset stagger counter after a gap (new cell transition burst)
            auto nowMs = NowSteadyMs();
            if (nowMs - sLastStaggerTimeMs.load() > kStaggerResetMs) {
                sStaggerIndex.store(0);
            }
            sLastStaggerTimeMs.store(nowMs);

            // Let the engine's initial equip pass settle before dressing newly attached NPCs.
            outfitDelayMs = settleMs + sStaggerIndex.fetch_add(1) * kStaggerMs;
            QueueOutfitReEquip(actor->GetHandle(), outfitDelayMs, true);
            outfitQueued = true;
        }

        // Cell attach - re-equip wig after post-load settle and any pending outfit task.
        if (WigManager::GetSingleton().HasPendingHeadwear(actor) ||
            WigAssignments::GetSingleton().HasAssignment(actorId) ||
            WigAssignments::GetSingleton().HasAnySituation(actorId)) {
            const int32_t wigDelayMs = outfitQueued ? (outfitDelayMs + kWigInitialDelayMs) : (settleMs + kWigInitialDelayMs);
            QueueWigReEquip(actor->GetHandle(), wigDelayMs, true);
        }
    } catch (const std::exception& e) {
        logger::error("CellHandler: uncaught exception in TESCellAttachDetachEvent: {}", e.what());
    } catch (...) {
        logger::error("CellHandler: unknown exception in TESCellAttachDetachEvent");
    }

    return RE::BSEventNotifyControl::kContinue;
}

RE::BSEventNotifyControl CellHandler::ProcessEvent(
    const RE::TESCellFullyLoadedEvent*                 event,
    RE::BSTEventSource<RE::TESCellFullyLoadedEvent>*)
{
    try {
        if (!event) {
            return RE::BSEventNotifyControl::kContinue;
        }

        // Cell finished loading - re-apply hair colors for nearby NPCs.
        // Catches followers who travel with the player (persistent refs).
        WigManager::GetSingleton().ReApplyAllHairColors();
        WigManager::GetSingleton().SchedulePlayerHairRetint();
    } catch (const std::exception& e) {
        logger::error("CellHandler: uncaught exception in TESCellFullyLoadedEvent: {}", e.what());
    } catch (...) {
        logger::error("CellHandler: unknown exception in TESCellFullyLoadedEvent");
    }

    return RE::BSEventNotifyControl::kContinue;
}

RE::BSEventNotifyControl CellHandler::ProcessEvent(
    const RE::MenuOpenCloseEvent*                 event,
    RE::BSTEventSource<RE::MenuOpenCloseEvent>*)
{
    try {
        if (!event || event->menuName != RE::LoadingMenu::MENU_NAME) {
            return RE::BSEventNotifyControl::kContinue;
        }

        if (event->opening) {
            sLoadingMenuOpen.store(true);
        } else {
            sPostLoadStaggerIndex.store(0);
            sLastLoadingCloseMs.store(NowSteadyMs());
            sLoadingMenuOpen.store(false);
        }
    } catch (const std::exception& e) {
        logger::error("CellHandler: uncaught exception in MenuOpenCloseEvent: {}", e.what());
    } catch (...) {
        logger::error("CellHandler: unknown exception in MenuOpenCloseEvent");
    }

    return RE::BSEventNotifyControl::kContinue;
}

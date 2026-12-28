#include "compat/OBodyCompat.h"
#include "DelayedTask.h"
#include "api/ModOverrides.h"
#include "api/SituationRules.h"
#include "compat/SceneCompat.h"
#include "outfit/OutfitAssignments.h"

#include <Windows.h>

#include <chrono>
#include <exception>
#include <string_view>
#include <tuple>
#include <unordered_set>
#include <utility>
#include <vector>

namespace
{
    class OBodyReadinessListener final : public OBody::API::IOBodyReadinessEventListener
    {
    public:
        void OBodyIsReady() override
        {
            try {
                OBodyCompat::GetSingleton().OnOBodyReady();
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OBodyIsReady: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OBodyIsReady");
            }
        }

        void OBodyIsNoLongerReady() override
        {
            try {
                OBodyCompat::GetSingleton().OnOBodyNoLongerReady();
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OBodyIsNoLongerReady: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OBodyIsNoLongerReady");
            }
        }
    };

    class OBodyActorChangeListener final : public OBody::API::IActorChangeEventListener
    {
    public:
        OnActorGenerated::Response OnActorGenerated(
            RE::Actor* actor,
            OnActorGenerated::Flags,
            OnActorGenerated::Payload& payload) override
        {
            try {
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    payload.presetName,
                    payload.responsiblePluginInterface,
                    false);
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OnActorGenerated: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorGenerated");
            }
            return OnActorGenerated::Response::None;
        }

        OnActorPresetChangedWithoutGeneration::Response OnActorPresetChangedWithoutGeneration(
            RE::Actor* actor,
            OnActorPresetChangedWithoutGeneration::Flags flags,
            OnActorPresetChangedWithoutGeneration::Payload& payload) override
        {
            try {
                const bool unassigned =
                    (static_cast<std::uint64_t>(flags) &
                        static_cast<std::uint64_t>(
                            OnActorPresetChangedWithoutGeneration::PresetWasUnassigned)) != 0;
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    payload.presetName,
                    payload.responsiblePluginInterface,
                    unassigned);
            } catch (const std::exception& e) {
                logger::error(
                    "OBodyCompat: uncaught exception in OnActorPresetChangedWithoutGeneration: {}",
                    e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorPresetChangedWithoutGeneration");
            }
            return OnActorPresetChangedWithoutGeneration::Response::None;
        }

        OnActorMorphsCleared::Response OnActorMorphsCleared(
            RE::Actor* actor,
            OnActorMorphsCleared::Flags,
            OnActorMorphsCleared::Payload& payload) override
        {
            try {
                OBodyCompat::GetSingleton().OnActorPresetEvent(
                    actor,
                    {},
                    payload.responsiblePluginInterface,
                    true);
            } catch (const std::exception& e) {
                logger::error("OBodyCompat: uncaught exception in OnActorMorphsCleared: {}", e.what());
            } catch (...) {
                logger::error("OBodyCompat: unknown exception in OnActorMorphsCleared");
            }
            return OnActorMorphsCleared::Response::None;
        }
    };

    OBodyReadinessListener g_readinessListener;
    OBodyActorChangeListener g_actorChangeListener;

    constexpr auto kAPISettleTime = std::chrono::seconds(8);
    constexpr auto kLegacySettleTime = std::chrono::seconds(8);
    constexpr auto kUnprocessedGraceTime = std::chrono::seconds(5);
    constexpr auto kNotReadyRetryDelay = std::chrono::milliseconds(500);
    constexpr auto kVRRestoreInFlightRetryDelay = std::chrono::milliseconds(100);

    bool IsLoadingMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME);
    }

    bool IsUnsafeRestoreMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && (
            ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME));
    }

    const RE::NiAVObject* GetActorBody3D(RE::Actor* actor)
    {
        if (!actor || !actor->Is3DLoaded()) {
            return nullptr;
        }
        const auto* body3D = actor->Get3D(false);
        return body3D ? body3D : actor->Get3D();
    }

    struct OBodyActorQuery
    {
        std::string currentPreset;
        bool processed{false};
        bool blacklisted{false};
    };

    OBodyActorQuery QueryActorOBodyState(OBody::API::IPluginInterface* api, RE::Actor* actor)
    {
        OBodyActorQuery out{};
        if (!api || !actor || !actor->GetActorBase()) {
            return out;
        }
        OBody::API::PresetAssignmentInformation info{};
        api->GetPresetAssignedToActor(actor, info);
        out.currentPreset.assign(info.presetName.data(), info.presetName.size());
        out.processed = api->ActorIsProcessed(actor);
        out.blacklisted = api->ActorIsBlacklisted(actor);
        return out;
    }

    std::unordered_set<RE::FormID> CollectTrackedActorIds()
    {
        std::unordered_set<RE::FormID> trackedIds;
        const auto assignments = OutfitAssignments::GetSingleton().GetAll();
        trackedIds.reserve(assignments.size() + 16);
        for (const auto& [actorId, assignment] : assignments) {
            (void)assignment;
            trackedIds.insert(actorId);
        }
        for (const auto actorId : ModOverrides::GetSingleton().Actors()) {
            trackedIds.insert(actorId);
        }
        auto& rules = SituationRules::GetSingleton();
        for (const auto actorId : rules.RuleActors()) {
            trackedIds.insert(actorId);
        }
        for (const auto actorId : rules.DressedActors()) {
            trackedIds.insert(actorId);
        }
        if (auto* player = RE::PlayerCharacter::GetSingleton()) {
            trackedIds.insert(player->GetFormID());
        }
        return trackedIds;
    }

    bool IsActorManagedByTailor(RE::FormID actorId)
    {
        if (auto* player = RE::PlayerCharacter::GetSingleton();
            player && player->GetFormID() == actorId) {
            return true;
        }
        auto& assignments = OutfitAssignments::GetSingleton();
        if (assignments.HasAssignment(actorId) ||
            assignments.HasAnySituation(actorId) ||
            assignments.IsRestoreDefaultPending(actorId)) {
            return true;
        }
        if (ModOverrides::GetSingleton().Contains(actorId)) {
            return true;
        }
        auto& rules = SituationRules::GetSingleton();
        return rules.HasActorRules(actorId) || rules.IsDressed(actorId);
    }

    std::chrono::milliseconds ClampPositiveMs(std::chrono::steady_clock::duration remaining)
    {
        if (remaining.count() <= 0) {
            return std::chrono::milliseconds(1);
        }
        const auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(remaining);
        return ms.count() > 0 ? ms : std::chrono::milliseconds(1);
    }
}

OBodyCompat& OBodyCompat::GetSingleton()
{
    static OBodyCompat singleton;
    return singleton;
}

void OBodyCompat::ClearSessionStateLocked()
{
    _capturedPresets.clear();
    _actorEventVersions.clear();
    _untrackedEventSeq = 0;
    _legacyWaitStarted.clear();
    _unprocessedWaitStarted.clear();
    _unprocessedFallbackActors.clear();
    _preparedActors.clear();
    _intentionallyUnassignedActors.clear();
    _waitingLogged.clear();
    _vrRestoreInFlight.clear();
    _unavailablePresets.clear();
    _awaitingPostLoadMenuClose = false;
    _expectingNewGameLoadingMenu = false;
    _newGameLoadingExpectUntil = {};
    _readyAt = {};
    _legacySessionStart = {};
}

bool OBodyCompat::ResolveStillLoadingLocked(
    bool sampledOpen,
    std::uint64_t sampledEventSeq) const
{
    return (_loadingMenuEventSeq.load(std::memory_order_acquire) != sampledEventSeq)
        ? _loadingMenuEventOpen
        : sampledOpen;
}

void OBodyCompat::RefreshPostLoadSettleLocked(
    std::chrono::steady_clock::time_point now,
    bool loadingMenuOpen)
{
    if (!_awaitingPostLoadMenuClose) {
        if (_expectingNewGameLoadingMenu && now >= _newGameLoadingExpectUntil) {
            _expectingNewGameLoadingMenu = false;
            _newGamePending = false;
            _newGameLoadingExpectUntil = {};
        }
        return;
    }
    _legacyWaitStarted.clear();
    if (_readyAt.time_since_epoch().count() != 0) {
        _readyAt = now;
    }
    if (_legacySessionStart.time_since_epoch().count() != 0) {
        _legacySessionStart = now;
    }
    if (!loadingMenuOpen) {
        _awaitingPostLoadMenuClose = false;
        _expectingNewGameLoadingMenu = false;
        _newGamePending = false;
        _newGameLoadingExpectUntil = {};
    }
}

void OBodyCompat::OnLoadingMenuOpened()
{
    std::lock_guard lock(_stateMutex);
    const auto now = std::chrono::steady_clock::now();
    _loadingMenuEventOpen = true;
    _loadingMenuEventSeq.fetch_add(1, std::memory_order_release);

    const bool expectingNewGame =
        _expectingNewGameLoadingMenu && now < _newGameLoadingExpectUntil;
    _expectingNewGameLoadingMenu = false;
    _newGamePending = false;
    _newGameLoadingExpectUntil = {};

    const bool settlingApi = _readyAt.time_since_epoch().count() != 0 &&
        (now - _readyAt < kAPISettleTime);
    const bool settlingLegacy = _legacySessionStart.time_since_epoch().count() != 0 &&
        (now - _legacySessionStart < kLegacySettleTime);
    if (!expectingNewGame && !settlingApi && !settlingLegacy) {
        return;
    }
    _awaitingPostLoadMenuClose = true;
    _legacyWaitStarted.clear();
    if (_readyAt.time_since_epoch().count() != 0) {
        _readyAt = now;
    }
    if (_legacySessionStart.time_since_epoch().count() != 0) {
        _legacySessionStart = now;
    }
}

void OBodyCompat::OnLoadingMenuClosed()
{
    std::lock_guard lock(_stateMutex);
    const auto now = std::chrono::steady_clock::now();
    _loadingMenuEventOpen = false;
    _loadingMenuCloseSeq.fetch_add(1, std::memory_order_release);
    _loadingMenuEventSeq.fetch_add(1, std::memory_order_release);
    _expectingNewGameLoadingMenu = false;
    _newGamePending = false;
    _newGameLoadingExpectUntil = {};
    RefreshPostLoadSettleLocked(now, false);
}

std::uint64_t OBodyCompat::ActorEventVersionLocked(RE::FormID actorId) const
{
    const auto it = _actorEventVersions.find(actorId);
    return it != _actorEventVersions.end() ? it->second : _untrackedEventSeq;
}

void OBodyCompat::DetectInstalled(const SKSE::LoadInterface* loadInterface)
{
    constexpr std::uint32_t kMinSKSEForGetPluginInfo = 0x02000120u;  // SKSE64 2.0.18
    const SKSE::PluginInfo* pluginInfo = nullptr;
    if (loadInterface && !REL::Module::IsVR() &&
        loadInterface->SKSEVersion() >= kMinSKSEForGetPluginInfo) {
        pluginInfo = loadInterface->GetPluginInfo("OBody");
    }
    const bool detected = pluginInfo != nullptr || GetModuleHandleA("OBody.dll") != nullptr;
    _installed.store(detected);

    if (pluginInfo) {
        logger::info(
            "OBodyCompat: detected SKSE plugin '{}' version 0x{:08X}",
            pluginInfo->name ? pluginInfo->name : "OBody",
            pluginInfo->version);
    } else if (detected) {
        logger::info("OBodyCompat: detected loaded OBody.dll");
    } else {
        logger::info("OBodyCompat: OBody SKSE plugin not detected");
    }
}

void OBodyCompat::RequestAPI()
{
    if (!_installed.load()) {
        if (GetModuleHandleA("OBody.dll")) {
            _installed.store(true);
            logger::info("OBodyCompat: detected loaded OBody.dll at kPostPostLoad");
        } else {
            return;
        }
    }

    if (_apiRequested.exchange(true)) {
        return;
    }

    auto* messaging = SKSE::GetMessagingInterface();
    if (!messaging) {
        logger::warn("OBodyCompat: messaging interface unavailable; suppressing generic morph refresh");
        return;
    }

    OBody::API::SKSEMessages::RequestPluginInterface request{};
    request.version = OBody::API::PluginAPIVersion::Latest;
    request.pluginInterface = &_api;
    request.readinessEventListener = std::addressof(g_readinessListener);

    const bool dispatched = messaging->Dispatch(
        OBody::API::SKSEMessages::RequestPluginInterface::type,
        std::addressof(request),
        sizeof(request),
        "OBody");

    if (!dispatched || !_api) {
        logger::warn(
            "OBodyCompat: OBody is installed, but its plugin API did not respond. "
            "Tailor will suppress the generic NiNode morph refresh for OBody compatibility.");
        return;
    }

    logger::info("OBodyCompat: OBody plugin API acquired; waiting for readiness");
}

void OBodyCompat::OnOBodyReady()
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        _apiReady.store(false);
        ++_sessionGeneration;
        ClearSessionStateLocked();
        generation = _sessionGeneration;
    }

    api->SetOwner("Tailor");
    if (!api->HasRegisteredEventListener(g_actorChangeListener)) {
        if (!api->RegisterEventListener(g_actorChangeListener)) {
            logger::warn("OBodyCompat: could not register OBody actor-change listener");
        }
    }

    // OBody has just loaded its cosave registry. Copy exact assignments outside
    // _stateMutex before actor initialization can replace missing live markers.
    const auto trackedIds = CollectTrackedActorIds();
    std::unordered_map<RE::FormID, std::string> snapshot;
    for (const auto actorId : trackedIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }

        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace(actorId, std::string(preset.presetName));
        }
    }

    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    std::size_t capturedCount = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration) {
            return;
        }
        for (auto& [actorId, presetName] : snapshot) {
            if (_intentionallyUnassignedActors.contains(actorId) ||
                _actorEventVersions.contains(actorId)) {
                continue;
            }
            _capturedPresets.try_emplace(actorId, std::move(presetName));
        }
        capturedCount = _capturedPresets.size();
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _readyAt = now;
        _awaitingPostLoadMenuClose = stillLoading;
        const bool expectLoading = !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        _expectingNewGameLoadingMenu = expectLoading;
        _newGameLoadingExpectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
        _apiReady.store(true);
    }

    logger::info(
        "OBodyCompat: OBody API is ready; captured {} Tailor-managed preset assignment(s)",
        capturedCount);
}

void OBodyCompat::RebuildReadySnapshotIfStillReady(bool forNewGame)
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (!_apiReady.load() || _readyAt.time_since_epoch().count() != 0) {
            return;
        }
        ++_sessionGeneration;
        ClearSessionStateLocked();
        generation = _sessionGeneration;
    }

    api->SetOwner("Tailor");
    if (!api->HasRegisteredEventListener(g_actorChangeListener)) {
        if (!api->RegisterEventListener(g_actorChangeListener)) {
            logger::warn("OBodyCompat: could not register OBody actor-change listener");
        }
    }

    const auto trackedIds = CollectTrackedActorIds();
    std::unordered_map<RE::FormID, std::string> snapshot;
    for (const auto actorId : trackedIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }

        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace(actorId, std::string(preset.presetName));
        }
    }

    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    std::size_t capturedCount = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return;
        }
        for (auto& [actorId, presetName] : snapshot) {
            if (_intentionallyUnassignedActors.contains(actorId) ||
                _actorEventVersions.contains(actorId)) {
                continue;
            }
            _capturedPresets.try_emplace(actorId, std::move(presetName));
        }
        capturedCount = _capturedPresets.size();
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _readyAt = now;
        _awaitingPostLoadMenuClose = stillLoading;
        const bool expectLoading = forNewGame && !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        _expectingNewGameLoadingMenu = expectLoading;
        _newGameLoadingExpectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
    }

    logger::info(
        "OBodyCompat: rebuilt OBody snapshot for {} Tailor-managed preset assignment(s)",
        capturedCount);
}

void OBodyCompat::CaptureTrackedPresets()
{
    auto* api = _api;
    if (!api) {
        return;
    }

    std::uint64_t generation = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (!_apiReady.load() || _readyAt.time_since_epoch().count() == 0) {
            return;
        }
        generation = _sessionGeneration;
    }

    const auto trackedIds = CollectTrackedActorIds();
    std::vector<std::pair<RE::FormID, std::uint64_t>> candidates;
    candidates.reserve(trackedIds.size());
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return;
        }
        for (const auto actorId : trackedIds) {
            if (_capturedPresets.contains(actorId) ||
                _intentionallyUnassignedActors.contains(actorId)) {
                continue;
            }
            candidates.emplace_back(actorId, ActorEventVersionLocked(actorId));
        }
    }

    if (candidates.empty()) {
        return;
    }

    std::vector<std::tuple<RE::FormID, std::uint64_t, std::string>> snapshot;
    snapshot.reserve(candidates.size());
    for (const auto& [actorId, ver] : candidates) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->GetActorBase()) {
            continue;
        }
        OBody::API::PresetAssignmentInformation preset{};
        api->GetPresetAssignedToActor(actor, preset);
        if (!preset.presetName.empty()) {
            snapshot.emplace_back(actorId, ver, std::string(preset.presetName));
        }
    }

    if (snapshot.empty()) {
        return;
    }

    std::lock_guard lock(_stateMutex);
    if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
        return;
    }
    for (auto& [actorId, ver, presetName] : snapshot) {
        if (_intentionallyUnassignedActors.contains(actorId) ||
            ActorEventVersionLocked(actorId) != ver) {
            continue;
        }
        _capturedPresets.try_emplace(actorId, std::move(presetName));
    }
}

void OBodyCompat::OnOBodyNoLongerReady()
{
    {
        std::lock_guard lock(_stateMutex);
        _apiReady.store(false);
        ++_sessionGeneration;
        ClearSessionStateLocked();
    }
    logger::info("OBodyCompat: OBody API is no longer ready");
}

void OBodyCompat::OnPreLoadGame()
{
    // Invalidate current-session state and in-flight VR tasks without forcing
    // _apiReady false or zeroing _readyAt: if the user cancels a missing-content
    // load prompt, OBody never reverts or re-emits OBodyIsReady(), and
    // kPostLoadGame never fires. Real loads clear _apiReady and _readyAt in
    // OnOBodyNoLongerReady(), or reset _readyAt in OnPostLoadGame().
    std::lock_guard lock(_stateMutex);
    const auto savedReadyAt = _readyAt;
    const auto savedLegacyStart = _legacySessionStart;
    _newGamePending = false;
    ++_sessionGeneration;
    ClearSessionStateLocked();
    if (_apiReady.load()) {
        _readyAt = savedReadyAt;
    }
    _legacySessionStart = savedLegacyStart;
}

void OBodyCompat::OnPostLoadGame()
{
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    bool needsRebuild = false;
    {
        std::lock_guard lock(_stateMutex);
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        _legacySessionStart = now;
        _legacyWaitStarted.clear();
        _newGamePending = false;
        _expectingNewGameLoadingMenu = false;
        _newGameLoadingExpectUntil = {};
        needsRebuild = (_api != nullptr && _apiReady.load() && _readyAt.time_since_epoch().count() == 0);
        if (!needsRebuild) {
            if (_api != nullptr && _apiReady.load() && _readyAt.time_since_epoch().count() != 0) {
                _readyAt = now;
            }
            _awaitingPostLoadMenuClose = stillLoading;
        }
    }

    if (needsRebuild) {
        RebuildReadySnapshotIfStillReady(false);
        return;
    }
    CaptureTrackedPresets();
}

void OBodyCompat::OnPreNewGame()
{
    // Invalidate prior-save state and in-flight VR tasks immediately without
    // clearing _apiReady, since OBody may remain ready across kNewGame.
    std::lock_guard lock(_stateMutex);
    _newGamePending = true;
    _preNewGameLoadingCloseSeq = _loadingMenuCloseSeq.load(std::memory_order_acquire);
    ++_sessionGeneration;
    ClearSessionStateLocked();
}

void OBodyCompat::OnNewGame()
{
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    bool alreadyReadyWithTimestamp = false;
    bool needsRebuild = false;
    {
        std::lock_guard lock(_stateMutex);
        const auto now = std::chrono::steady_clock::now();
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        const bool expectLoading = !stillLoading && _newGamePending &&
            (_loadingMenuCloseSeq.load(std::memory_order_acquire) == _preNewGameLoadingCloseSeq);
        const auto expectUntil = expectLoading
            ? (now + std::chrono::seconds(60))
            : std::chrono::steady_clock::time_point{};
        if (!_api || !_apiReady.load()) {
            // Do not bump _sessionGeneration here: OnPreNewGame already cleared
            // prior-session state, and bumping would abort an in-flight OnOBodyReady.
            _legacySessionStart = now;
            _legacyWaitStarted.clear();
            _awaitingPostLoadMenuClose = stillLoading;
            _expectingNewGameLoadingMenu = expectLoading;
            _newGameLoadingExpectUntil = expectUntil;
            return;
        }
        if (_readyAt.time_since_epoch().count() != 0) {
            _readyAt = now;
            _awaitingPostLoadMenuClose = stillLoading;
            _expectingNewGameLoadingMenu = expectLoading;
            _newGameLoadingExpectUntil = expectUntil;
            alreadyReadyWithTimestamp = true;
        } else {
            needsRebuild = true;
        }
    }

    if (alreadyReadyWithTimestamp) {
        CaptureTrackedPresets();
        return;
    }
    if (needsRebuild) {
        RebuildReadySnapshotIfStillReady(true);
    }
}

void OBodyCompat::OnActorPresetEvent(
    RE::Actor* actor,
    std::string_view presetName,
    OBody::API::IPluginInterfaceVersionIndependent* responsibleInterface,
    bool unassigned)
{
    if (!actor) return;
    if (responsibleInterface == _api) return;

    const auto actorId = actor->GetFormID();
    const bool managed = IsActorManagedByTailor(actorId);
    const char* ownerName = nullptr;
    bool logIntentional = false;

    {
        std::lock_guard lock(_stateMutex);
        const bool trackVersion =
            managed ||
            responsibleInterface != nullptr ||
            _capturedPresets.contains(actorId) ||
            _unprocessedWaitStarted.contains(actorId) ||
            _unprocessedFallbackActors.contains(actorId) ||
            _preparedActors.contains(actorId) ||
            _intentionallyUnassignedActors.contains(actorId) ||
            _vrRestoreInFlight.contains(actorId) ||
            _unavailablePresets.contains(actorId) ||
            _actorEventVersions.contains(actorId);
        if (trackVersion) {
            _actorEventVersions[actorId] = ++_nextEventVersion;
        } else {
            _untrackedEventSeq = ++_nextEventVersion;
        }
        _unprocessedWaitStarted.erase(actorId);
        _unprocessedFallbackActors.erase(actorId);
        _unavailablePresets.erase(actorId);
        _preparedActors.erase(actorId);

        // Events caused by Tailor's own exact restoration return early above.
        // A null responsible interface is OBody's automatic distribution, re-roll,
        // or blacklisting. Unassignment clears the saved baseline so OBody 5.x
        // re-rolls and newly blacklisted NPCs are not reverted by Tailor.
        if (!responsibleInterface) {
            if (unassigned) {
                _capturedPresets.erase(actorId);
            } else if (!presetName.empty()) {
                _intentionallyUnassignedActors.erase(actorId);
                if (managed && !_capturedPresets.contains(actorId)) {
                    _capturedPresets.emplace(actorId, std::string(presetName));
                }
            }
            return;
        }

        if (unassigned || presetName.empty()) {
            _capturedPresets.erase(actorId);
            _intentionallyUnassignedActors.insert(actorId);
        } else {
            _capturedPresets[actorId] = std::string(presetName);
            _intentionallyUnassignedActors.erase(actorId);
        }
        ownerName = responsibleInterface->owner ? responsibleInterface->owner : "unknown";
        logIntentional = true;
    }

    if (logIntentional) {
        logger::info(
            "OBodyCompat: recorded intentional OBody preset change for {} from '{}'",
            actor->GetDisplayFullName(),
            ownerName);
    }
}

bool OBodyCompat::TryCompleteUnprocessedGrace(
    RE::Actor* actor,
    RE::FormID actorId,
    std::uint64_t generation,
    std::uint64_t actorVersion,
    OBody::API::IPluginInterface* api)
{
    if (!actor || !api) {
        return false;
    }

    const auto* current3D = GetActorBody3D(actor);
    if (!current3D) {
        std::lock_guard lock(_stateMutex);
        if (generation == _sessionGeneration) {
            _unprocessedWaitStarted.erase(actorId);
        }
        return false;
    }

    const auto checkNow = std::chrono::steady_clock::now();
    bool completed = false;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != actorVersion) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _waitingLogged.erase(actorId);
            _preparedActors.insert(actorId);
            return true;
        }
        if (_capturedPresets.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
            return false;
        }
        if (_unprocessedFallbackActors.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _waitingLogged.erase(actorId);
            _preparedActors.insert(actorId);
            return true;
        }

        auto [it, inserted] = _unprocessedWaitStarted.try_emplace(
            actorId, UnprocessedWait{ checkNow, current3D });
        if (!inserted && it->second.loaded3D != current3D) {
            it->second = UnprocessedWait{ checkNow, current3D };
        }
        if (checkNow - it->second.startedAt < kUnprocessedGraceTime) {
            return false;
        }

        _unprocessedWaitStarted.erase(it);
        _waitingLogged.erase(actorId);
        _unprocessedFallbackActors.insert(actorId);
        _preparedActors.insert(actorId);
        completed = true;
    }

    if (completed) {
        logger::info(
            "OBodyCompat: {} remained unprocessed by OBody after settling; "
            "proceeding without an OBody preset",
            actor->GetDisplayFullName());
    }
    return completed;
}

bool OBodyCompat::PrepareActorForAutomaticOutfitChange(RE::Actor* actor)
{
    if (!_installed.load()) {
        return true;
    }
    if (!actor) {
        return false;
    }

    // Match OBody's own TESInit/equip-event eligibility filter. These actors
    // never receive an OBody processed marker, so waiting for one would block
    // their Tailor assignments forever.
    if (!actor->HasKeywordString("ActorTypeNPC") || actor->IsChild()) {
        return true;
    }

    const auto* npc = actor->GetActorBase();
    if (!npc) {
        return false;
    }

    const auto actorId = actor->GetFormID();
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    const auto now = std::chrono::steady_clock::now();
    auto* api = _api;

    // OBody 4.3.7 and earlier have no native API. Their performance path delays
    // setting the processed morph marker by 3-7 seconds, so wait beyond that
    // window. This is necessarily best-effort because those versions expose no
    // deterministic preset-restoration call.
    if (!api) {
        bool logLegacy = false;
        bool ready = false;
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
            RefreshPostLoadSettleLocked(now, stillLoading);
            if (_awaitingPostLoadMenuClose || stillLoading ||
                _legacySessionStart.time_since_epoch().count() == 0) {
                return false;
            }
            if (_preparedActors.contains(actorId)) {
                return true;
            }

            auto [it, inserted] = _legacyWaitStarted.try_emplace(actorId, now);
            logLegacy = inserted;
            if (now - it->second >= kLegacySettleTime) {
                _preparedActors.insert(actorId);
                _legacyWaitStarted.erase(it);
                ready = true;
            }
        }
        if (logLegacy) {
            logger::warn(
                "OBodyCompat: legacy OBody detected for {}; delaying automatic outfit changes for 8 seconds. "
                "Deterministic preset preservation requires OBody 4.4+",
                actor->GetDisplayFullName());
        }
        return ready;
    }

    std::uint64_t generation = 0;
    std::uint64_t actorVersion = 0;
    {
        bool logWaiting = false;
        bool waiting = false;
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
            RefreshPostLoadSettleLocked(now, stillLoading);
            if (_awaitingPostLoadMenuClose || !_apiReady.load() ||
                _readyAt.time_since_epoch().count() == 0 ||
                now - _readyAt < kAPISettleTime) {
                logWaiting = _waitingLogged.insert(actorId).second;
                waiting = true;
            } else {
                if (_vrRestoreInFlight.contains(actorId)) {
                    return false;
                }
                generation = _sessionGeneration;
                actorVersion = ActorEventVersionLocked(actorId);
            }
        }
        if (waiting) {
            if (logWaiting) {
                logger::info(
                    "OBodyCompat: holding automatic outfit change for {} until OBody and its Papyrus settings settle",
                    actor->GetDisplayFullName());
            }
            return false;
        }
    }

    // Query OBody outside _stateMutex so Tailor never nests _stateMutex -> OBody lock.
    const auto query = QueryActorOBodyState(api, actor);
    OBody::API::PresetCounts counts{};
    api->GetPresetCounts(counts);

    const bool female = npc->GetSex() == RE::SEX::kFemale;
    const bool hasAllowedPresetForSex = female ? counts.female > 0 : counts.male > 0;
    const bool hasAnyPresetForSex = female
        ? (counts.female + counts.femaleBlacklisted) > 0
        : (counts.male + counts.maleBlacklisted) > 0;

    std::string presetToRestore;
    bool needGraceCheck = false;
    bool needRestore = false;
    bool logNoPresets = false;
    bool logProcessedNoPreset = false;

    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != actorVersion ||
            _vrRestoreInFlight.contains(actorId)) {
            return false;
        }

        // Respect an explicit API/Papyrus unassignment. OBody intentionally has no
        // processed marker in this state, but its armor event path is safe to skip.
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            _unprocessedWaitStarted.erase(actorId);
            _unavailablePresets.erase(actorId);
            return true;
        }

        const auto unavailIt = _unavailablePresets.find(actorId);
        const bool currentIsUnavailable =
            unavailIt != _unavailablePresets.end() && unavailIt->second == query.currentPreset;
        const std::string effectiveCurrent = currentIsUnavailable ? std::string{} : query.currentPreset;
        if (unavailIt != _unavailablePresets.end() &&
            !query.currentPreset.empty() &&
            !currentIsUnavailable) {
            _unavailablePresets.erase(unavailIt);
        }

        if (query.processed || query.blacklisted || !effectiveCurrent.empty() ||
            _capturedPresets.contains(actorId)) {
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
        } else if (_unprocessedFallbackActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }

        const bool wasPrepared = _preparedActors.contains(actorId);
        if (wasPrepared && (query.processed || query.blacklisted)) {
            const auto captured = _capturedPresets.find(actorId);
            if (captured == _capturedPresets.end()) {
                if (!effectiveCurrent.empty()) {
                    _capturedPresets.emplace(actorId, effectiveCurrent);
                }
                _waitingLogged.erase(actorId);
                return true;
            }
            if (captured->second == effectiveCurrent) {
                _waitingLogged.erase(actorId);
                return true;
            }
        }

        if (wasPrepared) {
            // Distribution-key resets and marker loss do not emit another API-ready
            // event. Preserve the last known preset and wait for OBody to rebuild
            // the marker before Tailor emits armor events.
            _preparedActors.erase(actorId);
        }

        if (!effectiveCurrent.empty() && !_capturedPresets.contains(actorId)) {
            _capturedPresets.emplace(actorId, effectiveCurrent);
        }

        if (const auto captured = _capturedPresets.find(actorId); captured != _capturedPresets.end()) {
            presetToRestore = captured->second;
        } else if (!effectiveCurrent.empty()) {
            presetToRestore = effectiveCurrent;
        }

        if (!hasAnyPresetForSex || (presetToRestore.empty() && !hasAllowedPresetForSex)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            _unprocessedWaitStarted.erase(actorId);
            logNoPresets = true;
        } else if (query.blacklisted &&
                   (presetToRestore.empty() || effectiveCurrent == presetToRestore)) {
            // OBody ignores armor changes for blacklisted actors regardless of their
            // marker. Preserve a manually assigned captured preset when one exists,
            // but never wait on a marker that OBody itself does not require here.
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        } else if (!query.processed && !query.blacklisted && presetToRestore.empty()) {
            needGraceCheck = true;
        } else if (presetToRestore.empty()) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            logProcessedNoPreset = true;
        } else if (effectiveCurrent != presetToRestore || (!query.processed && !query.blacklisted)) {
            needRestore = true;
        } else {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
    }

    if (logNoPresets) {
        logger::info(
            "OBodyCompat: no OBody presets are available for {}; Tailor outfit change may proceed",
            actor->GetDisplayFullName());
        return true;
    }

    if (logProcessedNoPreset) {
        logger::info(
            "OBodyCompat: {} is processed with no saved preset name; automatic outfit change may proceed",
            actor->GetDisplayFullName());
        return true;
    }

    if (needGraceCheck) {
        if (TryCompleteUnprocessedGrace(actor, actorId, generation, actorVersion, api)) {
            return true;
        }

        bool logWaiting = false;
        {
            std::lock_guard lock(_stateMutex);
            if (generation == _sessionGeneration && _apiReady.load() && _api == api) {
                logWaiting = _waitingLogged.insert(actorId).second;
            }
        }
        if (logWaiting) {
            logger::info(
                "OBodyCompat: holding automatic outfit change for {} until OBody's processed marker is present",
                actor->GetDisplayFullName());
        }
        return false;
    }

    if (!needRestore) {
        return true;
    }

    // Both SE/AE and VR skip synchronous/queued morph restoration during unsafe
    // menus, unloaded 3D, or active non-override scenes on living actors.
    if (IsUnsafeRestoreMenuOpen() || !actor->Is3DLoaded()) {
        return false;
    }
    if (!actor->IsDead() &&
        !ModOverrides::GetSingleton().Contains(actorId) &&
        SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
        return false;
    }

    auto handleUnavailablePreset = [&](const std::string& missingPreset) -> bool {
        std::uint64_t preFreshVer = 0;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return false;
            }
            preFreshVer = ActorEventVersionLocked(actorId);
        }

        const auto fresh = QueryActorOBodyState(api, actor);
        bool acceptedFresh = false;
        bool acceptedWithoutName = false;
        std::string acceptedName;

        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration ||
                !_apiReady.load() ||
                _api != api ||
                ActorEventVersionLocked(actorId) != preFreshVer) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                return true;
            }
            const auto cap = _capturedPresets.find(actorId);
            if (cap == _capturedPresets.end() || cap->second != missingPreset) {
                // Baseline was cleared or changed concurrently; retry with updated state.
                return false;
            }
            _capturedPresets.erase(cap);

            _unavailablePresets[actorId] = missingPreset;
            if (!fresh.currentPreset.empty() &&
                fresh.currentPreset != missingPreset &&
                (fresh.processed || fresh.blacklisted)) {
                _capturedPresets[actorId] = fresh.currentPreset;
                _unavailablePresets.erase(actorId);
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                acceptedFresh = true;
                acceptedName = fresh.currentPreset;
            } else if (fresh.processed || fresh.blacklisted) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                acceptedWithoutName = true;
            }
        }

        if (acceptedFresh) {
            logger::warn(
                "OBodyCompat: saved preset '{}' is unavailable for {}; accepting OBody's current preset '{}'",
                missingPreset,
                actor->GetDisplayFullName(),
                acceptedName);
            return true;
        }
        if (acceptedWithoutName) {
            logger::warn(
                "OBodyCompat: saved preset '{}' is unavailable for {}; actor is already handled by OBody",
                missingPreset,
                actor->GetDisplayFullName());
            return true;
        }
        return false;
    };

    if (REL::Module::IsVR()) {
        struct InFlightGuard
        {
            OBodyCompat* self;
            RE::FormID id;
            std::uint64_t gen;
            bool active{true};

            ~InFlightGuard()
            {
                if (!active) return;
                try {
                    std::lock_guard guardLock(self->_stateMutex);
                    if (gen == self->_sessionGeneration) {
                        self->_vrRestoreInFlight.erase(id);
                    }
                } catch (...) {
                }
            }
        };

        bool alreadyUnavailable = false;
        bool shouldQueue = false;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration ||
                !_apiReady.load() ||
                _api != api ||
                ActorEventVersionLocked(actorId) != actorVersion) {
                return false;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                _preparedActors.insert(actorId);
                _waitingLogged.erase(actorId);
                return true;
            }
            const auto cap = _capturedPresets.find(actorId);
            if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
                return false;
            }
            if (const auto unavailIt = _unavailablePresets.find(actorId);
                unavailIt != _unavailablePresets.end() && unavailIt->second == presetToRestore) {
                alreadyUnavailable = true;
            } else {
                shouldQueue = _vrRestoreInFlight.insert(actorId).second;
            }
        }

        if (alreadyUnavailable) {
            return handleUnavailablePreset(presetToRestore);
        }

        if (shouldQueue) {
            InFlightGuard queueGuard{ this, actorId, generation };
            const auto handle = actor->GetHandle();

            const bool queued = Tailor::Delayed::QueueMorphTask(
                [this, api, handle, actorId, expectedPreset = std::move(presetToRestore), generation]() {
                    InFlightGuard taskGuard{ this, actorId, generation };

                    if (IsUnsafeRestoreMenuOpen()) {
                        return;
                    }

                    auto actorPtr = handle.get();
                    auto* target = actorPtr.get();
                    if (!target || !target->GetActorBase() || !target->Is3DLoaded()) {
                        return;
                    }
                    if (!target->IsDead() &&
                        !ModOverrides::GetSingleton().Contains(actorId) &&
                        SceneCompat::GetSingleton().ShouldSuppressAutoDress(target)) {
                        return;
                    }

                    {
                        std::lock_guard taskLock(_stateMutex);
                        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                            return;
                        }
                        if (_intentionallyUnassignedActors.contains(actorId)) {
                            return;
                        }
                        const auto cap = _capturedPresets.find(actorId);
                        if (cap == _capturedPresets.end() || cap->second != expectedPreset) {
                            return;
                        }
                    }

                    OBody::API::AssignPresetPayload payload{};
                    payload.flags = OBody::API::AssignPresetPayload::ForceImmediateApplicationOfMorphs;
                    payload.presetName = expectedPreset;
                    const bool assigned = api->AssignPresetToActor(target, payload);

                    bool logFailure = false;
                    bool logSuccess = false;
                    {
                        std::lock_guard taskLock(_stateMutex);
                        if (generation != _sessionGeneration) {
                            taskGuard.active = false;
                            return;
                        }
                        _vrRestoreInFlight.erase(actorId);
                        taskGuard.active = false;

                        if (_intentionallyUnassignedActors.contains(actorId)) {
                            return;
                        }
                        const auto cap = _capturedPresets.find(actorId);
                        if (cap == _capturedPresets.end() || cap->second != expectedPreset) {
                            return;
                        }

                        if (!assigned) {
                            _unavailablePresets[actorId] = expectedPreset;
                            _capturedPresets.erase(cap);
                            logFailure = true;
                        } else {
                            _unavailablePresets.erase(actorId);
                            logSuccess = true;
                        }
                    }

                    if (logFailure) {
                        logger::warn(
                            "OBodyCompat: saved preset '{}' is unavailable for {} on VR; will allow fallback",
                            expectedPreset,
                            target->GetDisplayFullName());
                    } else if (logSuccess) {
                        logger::info(
                            "OBodyCompat: restored exact preset '{}' for {} on VR before Tailor outfit change",
                            expectedPreset,
                            target->GetDisplayFullName());
                    }
                });

            if (queued) {
                queueGuard.active = false;
            }
        }
        return false;
    }

    // Re-verify baseline right before calling AssignPresetToActor on SE/AE.
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != actorVersion ||
            _vrRestoreInFlight.contains(actorId)) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
        const auto cap = _capturedPresets.find(actorId);
        if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
            return false;
        }
    }

    OBody::API::AssignPresetPayload payload{};
    payload.flags = OBody::API::AssignPresetPayload::ForceImmediateApplicationOfMorphs;
    payload.presetName = presetToRestore;
    const bool assigned = api->AssignPresetToActor(actor, payload);

    if (!assigned) {
        if (handleUnavailablePreset(presetToRestore)) {
            return true;
        }
        logger::warn(
            "OBodyCompat: saved preset '{}' is unavailable for {}; retrying with OBody fallback",
            presetToRestore,
            actor->GetDisplayFullName());
        return false;
    }

    // OBody's return value only means that the preset name was found.
    // Verify the registry name and current-key marker after the exact
    // assignment before allowing Tailor's armor events to proceed.
    std::uint64_t postAssignVer = 0;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
            return false;
        }
        postAssignVer = ActorEventVersionLocked(actorId);
    }

    const auto restored = QueryActorOBodyState(api, actor);
    bool logNotProcessedYet = false;
    {
        std::lock_guard lock(_stateMutex);
        if (generation != _sessionGeneration ||
            !_apiReady.load() ||
            _api != api ||
            ActorEventVersionLocked(actorId) != postAssignVer) {
            return false;
        }
        if (_intentionallyUnassignedActors.contains(actorId)) {
            if (!restored.currentPreset.empty()) {
                return false;
            }
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
            return true;
        }
        const auto cap = _capturedPresets.find(actorId);
        if (cap == _capturedPresets.end() || cap->second != presetToRestore) {
            return false;
        }
        if ((!restored.blacklisted && !restored.processed) ||
            restored.currentPreset != presetToRestore) {
            logNotProcessedYet = true;
        } else {
            _unavailablePresets.erase(actorId);
            _preparedActors.insert(actorId);
            _waitingLogged.erase(actorId);
        }
    }

    if (logNotProcessedYet) {
        logger::info(
            "OBodyCompat: exact preset '{}' was accepted for {}, but OBody is not processed yet; retaining retry",
            presetToRestore,
            actor->GetDisplayFullName());
        return false;
    }

    logger::info(
        "OBodyCompat: restored exact preset '{}' for {} before Tailor outfit change",
        presetToRestore,
        actor->GetDisplayFullName());
    return true;
}

bool OBodyCompat::TryRefreshMorphs(RE::Actor*)
{
    if (!_installed.load()) {
        return false;
    }

    if (!_passiveModeLogged.exchange(true)) {
        logger::info(
            "OBodyCompat: leaving morph and ORefit updates to OBody's armor equip events; "
            "Tailor will not request a full preset reapplication");
    }

    return true;
}

bool OBodyCompat::IsSafeToApplyMorphs(RE::Actor* actor)
{
    return !EvaluateMorphApplyDelay(actor).has_value();
}

std::optional<std::chrono::milliseconds> OBodyCompat::EvaluateMorphApplyDelay(RE::Actor* actor)
{
    if (!_installed.load()) {
        return std::nullopt;
    }
    if (!actor) {
        return std::chrono::milliseconds(0);
    }
    if (!actor->HasKeywordString("ActorTypeNPC") || actor->IsChild()) {
        return std::nullopt;
    }

    const auto actorId = actor->GetFormID();
    const auto eventSeq = _loadingMenuEventSeq.load(std::memory_order_acquire);
    const bool loadingOpen = IsLoadingMenuOpen();
    const auto now = std::chrono::steady_clock::now();
    auto* api = _api;

    if (!api) {
        std::lock_guard lock(_stateMutex);
        const bool stillLoading = ResolveStillLoadingLocked(loadingOpen, eventSeq);
        RefreshPostLoadSettleLocked(now, stillLoading);
        if (_awaitingPostLoadMenuClose || stillLoading) {
            return kNotReadyRetryDelay;
        }
        if (_preparedActors.contains(actorId)) {
            return std::nullopt;
        }
        if (auto it = _legacyWaitStarted.find(actorId); it != _legacyWaitStarted.end()) {
            if (now - it->second < kLegacySettleTime) {
                return ClampPositiveMs(kLegacySettleTime - (now - it->second));
            }
            _preparedActors.insert(actorId);
            _legacyWaitStarted.erase(it);
            return std::nullopt;
        }
        if (_legacySessionStart.time_since_epoch().count() == 0) {
            return kNotReadyRetryDelay;
        }
        if (now - _legacySessionStart < kLegacySettleTime) {
            return ClampPositiveMs(kLegacySettleTime - (now - _legacySessionStart));
        }
        return std::nullopt;
    }

    const auto* npc = actor->GetActorBase();
    if (!npc) {
        return std::chrono::milliseconds(0);
    }

    const auto* current3D = GetActorBody3D(actor);
    if (!current3D) {
        std::lock_guard lock(_stateMutex);
        _unprocessedWaitStarted.erase(actorId);
        return std::chrono::milliseconds(0);
    }

    for (int attempt = 0; attempt < 3; ++attempt) {
        const auto attemptEventSeq = attempt == 0
            ? eventSeq
            : _loadingMenuEventSeq.load(std::memory_order_acquire);
        const bool attemptLoadingOpen = attempt == 0 ? loadingOpen : IsLoadingMenuOpen();
        const auto attemptNow = attempt == 0 ? now : std::chrono::steady_clock::now();
        std::uint64_t generation = 0;
        std::uint64_t actorVersion = 0;
        bool settled = false;
        std::chrono::steady_clock::duration settleRemaining{};
        {
            std::lock_guard lock(_stateMutex);
            const bool stillLoading = ResolveStillLoadingLocked(attemptLoadingOpen, attemptEventSeq);
            RefreshPostLoadSettleLocked(attemptNow, stillLoading);
            if (_awaitingPostLoadMenuClose || !_apiReady.load() ||
                _readyAt.time_since_epoch().count() == 0) {
                return kNotReadyRetryDelay;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return std::nullopt;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return kVRRestoreInFlightRetryDelay;
            }
            generation = _sessionGeneration;
            actorVersion = ActorEventVersionLocked(actorId);
            const auto elapsed = attemptNow - _readyAt;
            settled = (elapsed >= kAPISettleTime);
            if (!settled) {
                settleRemaining = kAPISettleTime - elapsed;
            }
        }

        const auto query = QueryActorOBodyState(api, actor);
        if (query.processed || query.blacklisted) {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return kNotReadyRetryDelay;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return std::nullopt;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return kVRRestoreInFlightRetryDelay;
            }
            if (ActorEventVersionLocked(actorId) != actorVersion) {
                continue;
            }
            _unprocessedWaitStarted.erase(actorId);
            _unprocessedFallbackActors.erase(actorId);
            return std::nullopt;
        }

        OBody::API::PresetCounts counts{};
        api->GetPresetCounts(counts);
        const bool female = npc->GetSex() == RE::SEX::kFemale;
        const bool hasAllowedPresetForSex = female ? counts.female > 0 : counts.male > 0;
        const bool hasAnyPresetForSex = female
            ? (counts.female + counts.femaleBlacklisted) > 0
            : (counts.male + counts.maleBlacklisted) > 0;

        bool retryOnVersion = false;
        bool logFallback = false;
        std::optional<std::chrono::milliseconds> result;
        {
            std::lock_guard lock(_stateMutex);
            if (generation != _sessionGeneration || !_apiReady.load() || _api != api) {
                return kNotReadyRetryDelay;
            }
            if (_intentionallyUnassignedActors.contains(actorId)) {
                return std::nullopt;
            }
            if (_vrRestoreInFlight.contains(actorId)) {
                return kVRRestoreInFlightRetryDelay;
            }
            if (ActorEventVersionLocked(actorId) != actorVersion) {
                retryOnVersion = true;
            } else if (!hasAnyPresetForSex) {
                return std::nullopt;
            } else {
                const auto unavailIt = _unavailablePresets.find(actorId);
                const bool currentIsUnavailable =
                    unavailIt != _unavailablePresets.end() && unavailIt->second == query.currentPreset;
                const bool hasValidPreset =
                    (!query.currentPreset.empty() && !currentIsUnavailable) || _capturedPresets.contains(actorId);
                if (hasValidPreset) {
                    _unprocessedWaitStarted.erase(actorId);
                    _unprocessedFallbackActors.erase(actorId);
                    return kNotReadyRetryDelay;
                }
                if (_unprocessedFallbackActors.contains(actorId) || !hasAllowedPresetForSex) {
                    return std::nullopt;
                }
                if (!settled) {
                    return ClampPositiveMs(settleRemaining);
                }

                const auto checkNow = std::chrono::steady_clock::now();
                auto [it, inserted] = _unprocessedWaitStarted.try_emplace(
                    actorId, UnprocessedWait{ checkNow, current3D });
                if (!inserted && it->second.loaded3D != current3D) {
                    it->second = UnprocessedWait{ checkNow, current3D };
                }
                const auto elapsed = checkNow - it->second.startedAt;
                if (elapsed >= kUnprocessedGraceTime) {
                    _unprocessedWaitStarted.erase(it);
                    _waitingLogged.erase(actorId);
                    _unprocessedFallbackActors.insert(actorId);
                    _preparedActors.insert(actorId);
                    logFallback = true;
                } else {
                    result = ClampPositiveMs(kUnprocessedGraceTime - elapsed);
                }
            }
        }
        if (retryOnVersion) {
            continue;
        }
        if (logFallback) {
            logger::info(
                "OBodyCompat: {} remained unprocessed by OBody after settling; "
                "proceeding without an OBody preset",
                actor->GetDisplayFullName());
            return std::nullopt;
        }
        if (result.has_value()) {
            return result;
        }
    }

    return kVRRestoreInFlightRetryDelay;
}

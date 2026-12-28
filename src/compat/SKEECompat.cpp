#include "compat/SKEECompat.h"
#include "DelayedTask.h"
#include "Settings.h"
#include "api/ModOverrides.h"
#include "compat/OBodyCompat.h"
#include "compat/SceneCompat.h"

#include <memory>

namespace
{
    constexpr int kMaxMorphRetries = 25;
    constexpr int kMaxLoadingRetries = 60;
    constexpr auto kLoadingRetryDelay = std::chrono::milliseconds(500);

    bool IsLoadingMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME);
    }

    bool IsAbortMorphMenuOpen()
    {
        auto* ui = RE::UI::GetSingleton();
        return ui && (
            ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
            ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME));
    }

    bool IsUnsafeMorphMenuOpen()
    {
        return IsLoadingMenuOpen() || IsAbortMorphMenuOpen();
    }
}

SKEECompat& SKEECompat::GetSingleton()
{
    static SKEECompat singleton;
    return singleton;
}

void SKEECompat::RequestAPI()
{
    if (_requested.exchange(true)) {
        return;
    }

    auto* messaging = SKSE::GetMessagingInterface();
    if (!messaging) {
        return;
    }

    SKEE::InterfaceExchangeMessage msg{};
    messaging->Dispatch(
        SKEE::InterfaceExchangeMessage::kMessage_ExchangeInterface,
        &msg,
        sizeof(msg),
        "skee");

    if (!msg.interfaceMap) {
        logger::info("SKEECompat: skee64 not detected");
        return;
    }

    auto* raw = msg.interfaceMap->QueryInterface("BodyMorph");
    if (!raw) {
        logger::warn("SKEECompat: BodyMorph interface unavailable");
        return;
    }

    auto* bm = static_cast<SKEE::IBodyMorphInterface*>(raw);
    const auto version = bm->GetVersion();
    if (version < 4) {
        logger::warn("SKEECompat: BodyMorph interface v{} is too old (need v4+ for HasMorphs)", version);
        return;
    }

    _bodyMorph.store(bm, std::memory_order_release);
    logger::info("SKEECompat: acquired BodyMorph interface (v{})", version);
}

void SKEECompat::ResetForGameLoad()
{
    _loadGeneration.fetch_add(1, std::memory_order_acq_rel);
    std::lock_guard lock(_pendingMutex);
    _pendingTokens.clear();
}

bool SKEECompat::ApplyBodyMorphs(RE::Actor* actor) const
{
    if (!Settings::GetSingleton().GetRefreshMorphs()) {
        return false;
    }

    if (IsUnsafeMorphMenuOpen()) {
        return false;
    }

    auto* bm = _bodyMorph.load(std::memory_order_acquire);
    if (!bm || !actor || !actor->Is3DLoaded() || actor->IsDead()) {
        return false;
    }

    if (!ModOverrides::GetSingleton().Contains(actor->GetFormID()) &&
        SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
        return false;
    }

    if (!OBodyCompat::GetSingleton().IsSafeToApplyMorphs(actor)) {
        return false;
    }

    if (!bm->HasMorphs(actor)) {
        return false;
    }

    bm->ApplyBodyMorphs(actor, true);
    return true;
}

void SKEECompat::ApplyBodyMorphsOrScheduleRetry(
    const RE::ActorHandle& handle,
    int retriesRemaining,
    int loadingRetriesRemaining,
    bool onlyIfNoPendingToken)
{
    if (!Settings::GetSingleton().GetRefreshMorphs()) {
        return;
    }

    if (IsAbortMorphMenuOpen()) {
        return;
    }

    if (IsLoadingMenuOpen()) {
        if (loadingRetriesRemaining > 0) {
            QueueApplyBodyMorphsInternal(
                handle,
                kLoadingRetryDelay,
                retriesRemaining,
                loadingRetriesRemaining - 1,
                onlyIfNoPendingToken);
        }
        return;
    }

    auto actorPtr = handle.get();
    auto* actor = actorPtr.get();
    if (!actor || !actor->Is3DLoaded() || actor->IsDead()) {
        return;
    }

    if (!ModOverrides::GetSingleton().Contains(actor->GetFormID()) &&
        SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
        return;
    }

    auto* bm = _bodyMorph.load(std::memory_order_acquire);
    if (!bm || !bm->HasMorphs(actor)) {
        return;
    }

    const auto retryDelay = OBodyCompat::GetSingleton().EvaluateMorphApplyDelay(actor);
    if (!retryDelay.has_value()) {
        bm->ApplyBodyMorphs(actor, true);
        return;
    }

    if (retriesRemaining > 0 && retryDelay->count() > 0) {
        QueueApplyBodyMorphsInternal(
            handle,
            *retryDelay + std::chrono::milliseconds(50),
            retriesRemaining - 1,
            loadingRetriesRemaining,
            onlyIfNoPendingToken);
    }
}

void SKEECompat::ApplyBodyMorphsSafe(RE::ActorHandle handle)
{
    if (!Settings::GetSingleton().GetRefreshMorphs() || !IsAvailable() || !handle) {
        return;
    }

    if (!REL::Module::IsVR()) {
        ApplyBodyMorphsOrScheduleRetry(handle, kMaxMorphRetries, kMaxLoadingRetries, true);
        return;
    }

    const auto loadGen = _loadGeneration.load(std::memory_order_acquire);
    Tailor::Delayed::QueueMorphTask([this, handle, loadGen]() {
        if (loadGen != _loadGeneration.load(std::memory_order_acquire)) {
            return;
        }
        ApplyBodyMorphsOrScheduleRetry(handle, kMaxMorphRetries, kMaxLoadingRetries, true);
    });
}

void SKEECompat::QueueApplyBodyMorphs(RE::ActorHandle handle, std::chrono::milliseconds delay)
{
    QueueApplyBodyMorphsInternal(handle, delay, kMaxMorphRetries, kMaxLoadingRetries, false);
}

void SKEECompat::QueueApplyBodyMorphsInternal(
    RE::ActorHandle handle,
    std::chrono::milliseconds delay,
    int retriesRemaining,
    int loadingRetriesRemaining,
    bool onlyIfNoPendingToken)
{
    if (!Settings::GetSingleton().GetRefreshMorphs() || !IsAvailable() || !handle) {
        return;
    }

    struct PendingTokenCleanup
    {
        SKEECompat* self;
        std::uint32_t key;
        std::uint64_t token{0};
        std::atomic_bool active{false};

        PendingTokenCleanup(SKEECompat* a_self, std::uint32_t a_key)
            : self(a_self), key(a_key)
        {}

        ~PendingTokenCleanup()
        {
            if (!active.load(std::memory_order_acquire)) {
                return;
            }
            try {
                std::lock_guard lock(self->_pendingMutex);
                const auto it = self->_pendingTokens.find(key);
                if (it != self->_pendingTokens.end() && it->second == token) {
                    self->_pendingTokens.erase(it);
                }
            } catch (...) {
            }
        }
    };

    const auto key = handle.native_handle();
    auto cleanup = std::make_shared<PendingTokenCleanup>(this, key);
    std::uint64_t token = 0;
    {
        std::lock_guard lock(_pendingMutex);
        if (onlyIfNoPendingToken && _pendingTokens.contains(key)) {
            return;
        }
        token = ++_nextToken;
        _pendingTokens[key] = token;
        cleanup->token = token;
        cleanup->active.store(true, std::memory_order_release);
    }

    Tailor::Delayed::AddMorphTask(
        delay,
        [this, handle, key, token, retriesRemaining, loadingRetriesRemaining, cleanup = std::move(cleanup)]() {
            cleanup->active.store(false, std::memory_order_release);
            {
                std::lock_guard lock(_pendingMutex);
                const auto it = _pendingTokens.find(key);
                if (it == _pendingTokens.end() || it->second != token) {
                    return;
                }
                _pendingTokens.erase(it);
            }

            ApplyBodyMorphsOrScheduleRetry(handle, retriesRemaining, loadingRetriesRemaining, true);
        });
}

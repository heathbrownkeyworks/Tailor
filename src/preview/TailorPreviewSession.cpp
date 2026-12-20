#include "preview/TailorPreviewSession.h"
#include "compat/SmoothCamCameraHook.h"
#include "compat/SmoothCamCompat.h"
#include "events/SituationWeapons.h"
#include "ui/TailorUI.h"
#include <Windows.h>
#include <algorithm>
#include <chrono>
#include <cmath>
#include <filesystem>
#include <utility>

namespace Tailor::Preview
{
    namespace
    {
        constexpr float kStageFOV = 65.0f;
        constexpr const char* kCameraWaitMessage =
            "The live preview is waiting for the camera to return to first or third person.";
        constexpr const char* kSmoothCamMessage =
            "The live preview is off: SmoothCam did not hand over the camera. Everything else works.";
        constexpr const char* kSetupMessage =
            "The live preview could not start. Everything else works. Tailor.log says why.";
        constexpr const char* kBackdropMessage =
            "The live preview is off: the game can't find Tailor's backdrop. Check that Tailor.esp is enabled and Tailor.bsa is installed.";
        constexpr const char* kCameraLostMessage =
            "The live preview stopped: the camera left the preview. Reopen Tailor to try again.";

        // Diagnostics for the camera Tailor finds in an unexpected state (2026-11-15 reports: camera state 3, the
        // free camera, at every open beside Improved Camera NG, cause unproven). Module names say which plugin
        // owns a camera state or entered the free camera, so the next log names it.
        std::string ModuleOf(const void* address)
        {
            HMODULE module = nullptr;
            if (!address || !GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS |
                    GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT, static_cast<LPCWSTR>(address), &module) || !module) {
                return std::format("{:X}", reinterpret_cast<std::uintptr_t>(address));
            }
            wchar_t path[MAX_PATH]{};
            const auto name = GetModuleFileNameW(module, path, MAX_PATH) ?
                std::filesystem::path(path).filename().string() : std::string("?");
            return std::format("{}+{:X}", name, reinterpret_cast<std::uintptr_t>(address) - reinterpret_cast<std::uintptr_t>(module));
        }

        std::string DescribeCameraState(RE::PlayerCamera* camera)
        {
            auto* state = camera && camera->currentState ? camera->currentState.get() : nullptr;
            if (!state) return "none";
            const auto id = static_cast<std::uint32_t>(state->id);
            const auto& states = camera->GetRuntimeData().cameraStates;
            const bool gameSlot = id < std::size(states) && states[id].get() == state;
            return std::format("{} ({}, vtable {}, free camera={})", id,
                gameSlot ? "the game's own state" : "NOT the game's state for that number",
                ModuleOf(*reinterpret_cast<void* const*>(state)), camera->IsInFreeCameraMode());
        }

        // Set while Tailor itself starts the free camera, so the hook below logs only the entries of others.
        std::atomic<bool> tailorStartsFreeCamera{false};
        std::atomic<int> freeCameraEntriesLogged{0};

        struct FreeCameraBeginHook
        {
            static void thunk(RE::TESCameraState* state)
            {
                func(state);
                if (tailorStartsFreeCamera.load() || freeCameraEntriesLogged.fetch_add(1) >= 20) return;
                void* frames[16]{};
                const auto count = RtlCaptureStackBackTrace(1, 16, frames, nullptr);
                std::string stack;
                for (USHORT i = 0; i < count; ++i) stack += (i ? " <- " : "") + ModuleOf(frames[i]);
                logger::warn("Free camera entered by something other than Tailor (Tailor {}): {}",
                    TailorUI::GetSingleton().IsOpen() ? "open" : "closed", stack);
            }
            static inline REL::Relocation<decltype(thunk)> func;
        };
        constexpr float kPi = 3.14159265358979323846f;
        bool IsFinite(const RE::NiPoint3& a_point)
        {
            return std::isfinite(a_point.x) && std::isfinite(a_point.y) &&
                   std::isfinite(a_point.z);
        }

        bool NearlyEqual(float a_lhs, float a_rhs, float a_epsilon = 0.001f)
        {
            return std::abs(a_lhs - a_rhs) <= a_epsilon;
        }

        bool NearlyEqual(const RE::NiPoint3& a_lhs, const RE::NiPoint3& a_rhs)
        {
            return NearlyEqual(a_lhs.x, a_rhs.x) && NearlyEqual(a_lhs.y, a_rhs.y) &&
                   NearlyEqual(a_lhs.z, a_rhs.z);
        }

        bool NearlyEqual(
            const RE::BSTPoint2<float>& a_lhs,
            const RE::BSTPoint2<float>& a_rhs)
        {
            return NearlyEqual(a_lhs.x, a_rhs.x) && NearlyEqual(a_lhs.y, a_rhs.y);
        }


        std::int64_t NowMs()
        {
            return std::chrono::duration_cast<std::chrono::milliseconds>(
                std::chrono::steady_clock::now().time_since_epoch()).count();
        }

        // Sheathing dispels a bound weapon, so the preview must not put one away.
        bool HoldsBoundWeapon(RE::Actor* actor)
        {
            for (const bool left : {false, true}) {
                auto* object = actor->GetEquippedObject(left);
                auto* weapon = object ? object->As<RE::TESObjectWEAP>() : nullptr;
                if (weapon && weapon->IsBound()) return true;
            }
            return false;
        }
        // The game runs the Cursor Menu's update on worker threads, and a frame update made there was drawn half
        // done about one frame in a hundred: the backdrop missing behind the NPC, the flicker on a turn. So the
        // Cursor Menu only asks for the tick and the main-update hook runs it on the main thread; where that hook
        // never runs, the Cursor Menu ticks as it always did.
        std::atomic<std::uint64_t> requestedGeneration{0};
        std::atomic<bool> tickRequested{false}, mainUpdateRuns{false};

        struct CursorMenuAdvanceMovieHook
        {
            static void thunk(RE::CursorMenu* menu, float interval, std::uint32_t time)
            {
                func(menu, interval, time);
                // Every frame Tailor is open, with or without a preview session: a lost foreground or a pausing menu
                // over the page closes it. The Cursor Menu stays open while the page holds UI mode.
                TailorUI::GetSingleton().PollFocus();
                auto& session = TailorPreviewSession::GetSingleton();
                if (session.IsActive()) {
                    if (mainUpdateRuns.load()) {
                        requestedGeneration.store(session.Generation());
                        tickRequested.store(true);
                    } else {
                        session.Tick(session.Generation());
                    }
                }
            }
            static inline REL::Relocation<decltype(thunk)> func;
        };
    }

    bool ViewportRect::IsValid() const noexcept
    {
        return std::isfinite(x) && std::isfinite(y) && std::isfinite(width) &&
            std::isfinite(height) && x >= 0 && y >= 0 && width >= 0.05f &&
            height >= 0.05f && x + width <= 1.001f && y + height <= 1.001f;
    }
    TailorPreviewSession& TailorPreviewSession::GetSingleton()
    {
        static TailorPreviewSession singleton;
        return singleton;
    }
    void TailorPreviewSession::InstallHooks()
    {
        static std::once_flag installed;
        std::call_once(installed, []() {
            if (REL::Module::IsVR()) return;
            REL::Relocation<std::uintptr_t> table{RE::VTABLE_CursorMenu[0]};
            CursorMenuAdvanceMovieHook::func = table.write_vfunc(0x5, CursorMenuAdvanceMovieHook::thunk);
            logger::info("Tailor live actor preview frame hook installed");
            // Begin (01) runs whenever the free camera becomes the current state.
            REL::Relocation<std::uintptr_t> freeCamera{RE::VTABLE_FreeCameraState[0]};
            FreeCameraBeginHook::func = freeCamera.write_vfunc(0x1, FreeCameraBeginHook::thunk);
            // The frame update itself runs from the main-update hook, with or without SmoothCam.
            if (!InstallSmoothCamCameraHook()) logger::warn("Tailor live actor preview: no main-update hook; the frame update stays on the Cursor Menu's thread");
            PreviewScene::InstallHooks();
        });
    }
    void TailorPreviewSession::OnMainUpdate()
    {
        PreviewScene::RecordMainThread();
        mainUpdateRuns.store(true);
        if (!tickRequested.exchange(false)) return;
        auto& session = GetSingleton();
        if (session.IsActive()) session.Tick(requestedGeneration.load());
    }
    void TailorPreviewSession::RegisterEvents()
    {
        if (auto* source = RE::ScriptEventSourceHolder::GetSingleton()) source->AddEventSink<RE::TESEquipEvent>(this);
        if (auto* source = SKSE::GetNiNodeUpdateEventSource()) source->AddEventSink(this);
    }
    void TailorPreviewSession::NotifyAppearanceChanged(RE::Actor* actor)
    {
        // Callbacks can arrive inside manager locks; only publish an invalidation.
        if (actor && actor->GetFormID() == _targetFormID.load()) ++_appearanceRevision;
    }
    RE::BSEventNotifyControl TailorPreviewSession::ProcessEvent(
        const RE::TESEquipEvent* event, RE::BSTEventSource<RE::TESEquipEvent>*)
    {
        if (event && event->actor) NotifyAppearanceChanged(event->actor->As<RE::Actor>());
        return RE::BSEventNotifyControl::kContinue;
    }
    RE::BSEventNotifyControl TailorPreviewSession::ProcessEvent(
        const SKSE::NiNodeUpdateEvent* event, RE::BSTEventSource<SKSE::NiNodeUpdateEvent>*)
    {
        if (event && event->reference) NotifyAppearanceChanged(event->reference->As<RE::Actor>());
        return RE::BSEventNotifyControl::kContinue;
    }

    bool TailorPreviewSession::Begin(RE::ActorHandle a_target)
    {
        std::scoped_lock lock(_mutex);
        if (_policy.IsActive()) return _target == a_target;
        auto target = a_target.get();
        auto* actor = target.get();
        if (!actor || actor->IsDead() || !actor->Is3DLoaded() || REL::Module::IsVR()) {
            SetStatus(false, "Select a loaded NPC to preview.");
            return false;
        }
        if (!_policy.Begin()) return false;
        // The preview hides its target's weapons itself (PreviewScene), so the situation hiding
        // lets go of them: its shields come back, since an outfit can include one.
        SituationWeapons::GetSingleton().Show(actor->GetFormID());
        _closeQueued = false;
        _target = a_target;
        _viewport = {};
        _lastRoot = actor->Get3D(false);
        _missing3DSince = 0;
        _cameraWaitStarted = 0;
        _observedRevision = _appearanceRevision.load();
        _targetFormID.store(actor->GetFormID());
        _refresh = {};
        _orbit.Reset();
        _cameraApplied = false;
        _framingValid = false;
        _baseApproach = {};
        _framedFeet = {};
        // The preview frames the third-person body, which first person does not draw, and hides
        // the player's weapons, so drawn ones are put away, never a bound weapon, which sheathing
        // dispels. Flags carried over a target switch stay set until the session really ends.
        if (actor->IsPlayerRef()) {
            if (auto* camera = RE::PlayerCamera::GetSingleton(); camera && camera->IsInFirstPerson() && camera->ForceThirdPerson()) {
                _restoreFirstPerson = true;
            }
            if (auto* state = actor->AsActorState(); state && PutAwayForPreview(state->GetWeaponState(), HoldsBoundWeapon(actor))) {
                actor->DrawWeaponMagicHands(false);
                _redrawWeapons = true;
            }
        }
        AcquireTargetHold(actor);
        if (auto* player = RE::PlayerCharacter::GetSingleton()) {
            auto& flags = player->GetGameStatsData().byCharGenFlag;
            if (!flags.any(RE::PlayerCharacter::ByCharGenFlag::kDisableSaving)) {
                flags.set(RE::PlayerCharacter::ByCharGenFlag::kDisableSaving);
                _policy.Acquire(Ownership::SavingDisabled);
            }
        }
        SetStatus(false, actor->IsPlayerRef() ? "Preparing the live preview..." : "Preparing live NPC preview...");
        (void)_policy.Activate();
        logger::info("Tailor live actor preview: target={:08X}, movement-only hold, AI enabled={} (unchanged)",
            actor->GetFormID(), actor->IsAIEnabled());
        return true;
    }
    void TailorPreviewSession::AcquireTargetHold(RE::Actor* actor)
    {
        // The player is never held; menu input already stops their walking.
        if (actor->IsPlayerRef()) return;
        _movementHold.Acquire(*actor);
    }
    void TailorPreviewSession::EnforceMovementHold(RE::Actor* actor)
    {
        _movementHold.Enforce(*actor);
    }
    void TailorPreviewSession::ReleaseTargetHold(RE::Actor* actor) noexcept
    {
        if (actor) {
            _movementHold.Restore(*actor);
            logger::info("Tailor released target {:08X}: movement-only hold, AI enabled={} (unchanged)",
                actor->GetFormID(), actor->IsAIEnabled());
        }
        _movementHold.Reset();
    }
    void TailorPreviewSession::End(EndReason reason) noexcept
    {
        std::scoped_lock lock(_mutex);
        if (!_policy.BeginTeardown()) {
            // No session to end, but a Begin that failed after a target switch leaves that
            // switch's restores pending: settle them now.
            RestoreAfterSession(reason);
            return;
        }
        _targetFormID.store(0);
        _scene.End();
        ReleaseCamera();
        RestoreAfterSession(reason);
        auto target = _target.get();
        ReleaseTargetHold(target.get());
        if (_policy.Owns(Ownership::SavingDisabled)) {
            if (auto* player = RE::PlayerCharacter::GetSingleton()) {
                player->GetGameStatsData().byCharGenFlag.reset(RE::PlayerCharacter::ByCharGenFlag::kDisableSaving);
            }
        }
        _target = {};
        _orbit.Reset();
        _lastRoot = nullptr;
        _refresh = {};
        _viewport = {};
        SetStatus(false, "");
        _policy.FinishTeardown();
        logger::info("Tailor live actor preview ended (reason={})", static_cast<unsigned>(reason));
    }

    // Back to first person, and weapons out again, once the session really ends: a target
    // switch keeps both pending, a load or new game forgets them, and a dead player gets neither.
    void TailorPreviewSession::RestoreAfterSession(EndReason reason) noexcept
    {
        const bool targetSwitch = reason == EndReason::TargetSwitched;
        const bool worldReverting = reason == EndReason::PreLoadGame || reason == EndReason::NewGame;
        auto* player = RE::PlayerCharacter::GetSingleton();
        const bool alive = player && !player->IsDead();
        if (TakeEndOfSessionRestore(_restoreFirstPerson, targetSwitch, worldReverting) && alive) {
            if (auto* camera = RE::PlayerCamera::GetSingleton()) camera->ForceFirstPerson();
        }
        if (TakeEndOfSessionRestore(_redrawWeapons, targetSwitch, worldReverting) && alive) player->DrawWeaponMagicHands(true);
    }

    void TailorPreviewSession::SetViewport(ViewportRect viewport)
    {
        if (!viewport.IsValid()) return;
        std::scoped_lock lock(_mutex);
        if (!_policy.IsActive()) return;
        _viewport = viewport;
        _framingValid = false;
    }

    void TailorPreviewSession::Tick(std::uint64_t generation)
    {
        std::unique_lock lock(_mutex);
        if (!_policy.IsActive() || !_policy.Accepts(generation) || _closeQueued) return;
        auto& ui = TailorUI::GetSingleton();
        if (!ui.IsOpen() || !ui.HasFocus()) {
            _scene.ReleaseCullingBypass();
            QueueClose(generation, ui.IsOpen() ? EndReason::FocusLost : EndReason::UserClose);
            return;
        }
        auto target = _target.get();
        auto* actor = target.get();
        const auto close = [&](EndReason reason) {
            QueueClose(generation, reason);
        };
        // A preview that can't start, or loses its camera, ends alone: Tailor stays open and the stage says why.
        // Closing Tailor with it was the "opens and closes after a few seconds" of every camera conflict.
        const auto stop = [&](EndReason reason, const char* message) {
            QueueStop(generation, reason, message);
        };
        if (!actor || actor->IsDead() || actor->IsDisabled()) {
            _scene.ReleaseCullingBypass();
            close(EndReason::TargetLost);
            return;
        }
        const auto now = NowMs();
        const auto revision = _appearanceRevision.load();
        const bool changed = revision != _observedRevision;
        if (changed) {
            _observedRevision = revision;
            _refresh.Request(now);
        }
        EnforceMovementHold(actor);
        // The player is not held: when something moves them, frame them where they stand.
        if (actor->IsPlayerRef() && _framingValid && NeedsRecenter(_framedFeet, actor->GetPosition())) _framingValid = false;
        auto* root = actor->Get3D(false);
        if (!root) {
            _scene.ReleaseCullingBypass();
            if (!_missing3DSince) _missing3DSince = now;
            if (now - _missing3DSince > 3000) {
                close(EndReason::TargetLost);
                return;
            }
            return;
        }
        _missing3DSince = 0;
        const bool rebuilt = root != _lastRoot;
        if (rebuilt) {
            _lastRoot = root;
            _framingValid = false;
            _refresh.Request(now);
        }
        _refresh.AdvanceFrame();
        if (_refresh.IsSettled(now)) {
            _refresh.Complete();
            _framingValid = false;
        }
        // Equipment/morph updates process normally. The settling window only
        // invalidates camera framing; it never changes actor processing.
        if (!_viewport.IsValid()) return;
        if (!_policy.Owns(Ownership::Camera)) {
            auto& smoothCam = SmoothCamCompat::GetSingleton();
            const auto control = smoothCam.AcquireCameraControl();
            if (control == SmoothCamCompat::CameraControlResult::Pending) {
                if (!_cameraWaitStarted) _cameraWaitStarted = now;
                if (now - _cameraWaitStarted > 2000) {
                    logger::warn("Tailor preview camera declined: SmoothCam camera dispatcher timed out");
                    stop(EndReason::SetupFailed, kSmoothCamMessage);
                }
                return;
            }
            if (control == SmoothCamCompat::CameraControlResult::Denied) {
                logger::warn("Tailor preview camera declined: SmoothCam did not grant control");
                stop(EndReason::SetupFailed, kSmoothCamMessage);
                return;
            }
            if (smoothCam.OwnsCameraControl()) _policy.Acquire(Ownership::ExternalCamera);
            // Forcing third person, or a target switch, can leave the engine between views for a
            // few frames. A camera another mod holds can stay out longer: the preview waits for
            // ordinary first or third person as long as Tailor is open, and says so after 2 s.
            if (auto* camera = RE::PlayerCamera::GetSingleton(); camera && camera->currentState &&
                !camera->IsInFirstPerson() && !camera->IsInThirdPerson()) {
                if (!_cameraWaitStarted) _cameraWaitStarted = now;
                if (now - _cameraWaitStarted > 2000 && _statusMessage != kCameraWaitMessage) {
                    logger::warn("Tailor preview waiting: camera state {} is not ordinary first/third person; Tailor stays open",
                        DescribeCameraState(camera));
                    SetStatus(false, kCameraWaitMessage);
                    _statusDirty = false;
                    lock.unlock();
                    ui.SendPreviewState();
                }
                return;
            }
            if (_cameraWaitStarted && _statusMessage == kCameraWaitMessage) {
                logger::info("Tailor preview: the camera is back in ordinary first/third person");
            }
            if (!AcquireCamera(actor)) {
                stop(EndReason::SetupFailed, kSetupMessage);
                return;
            }
            if (!_scene.Begin(actor)) {
                stop(EndReason::SetupFailed, _scene.BackdropMissing() ? kBackdropMessage : kSetupMessage);
                return;
            }
        }
        auto* camera = RE::PlayerCamera::GetSingleton();
        if (!camera || camera->currentState.get() != _freeCameraState ||
            (!_framingValid && !CalculateFraming(actor)) || !ApplyCamera() ||
            !_scene.Tick(actor, _stagedTranslation, _cameraApproach, _framingCenter,
                _framingDistance, kStageFOV, now, changed || rebuilt)) {
            _scene.ReleaseCullingBypass();
            logger::warn("Tailor preview lost its camera: {}", DescribeCameraState(camera));
            stop(EndReason::CameraChanged, kCameraLostMessage);
            return;
        }
        SetStatus(true, "");
        const bool sendStatus = std::exchange(_statusDirty, false);
        lock.unlock();
        if (sendStatus) ui.SendPreviewState();
    }

    void TailorPreviewSession::QueueClose(std::uint64_t generation, EndReason reason)
    {
        if (_closeQueued) return;
        _closeQueued = true;
        const auto openGeneration = TailorUI::GetSingleton().OpenGeneration();
        SKSE::GetTaskInterface()->AddTask([this, generation, openGeneration, reason] {
            // A worker from an earlier preview must never tear down a later opening.
            auto& ui = TailorUI::GetSingleton();
            {
                std::scoped_lock lock(_mutex);
                if (!_policy.IsActive() || !_policy.Accepts(generation)) return;
                if (ui.OpenGeneration() != openGeneration) {
                    // Begin may precede the UI's generation publish during a target switch.
                    // The close is obsolete, but this still-active preview must keep ticking.
                    _closeQueued = false;
                    return;
                }
            }
            logger::info("Tailor preview requested close: generation={}, reason={}",
                generation, static_cast<unsigned>(reason));
            ui.CloseForLifecycle(reason);
        });
    }

    void TailorPreviewSession::QueueStop(std::uint64_t generation, EndReason reason, std::string message)
    {
        if (_closeQueued) return;
        _closeQueued = true;
        const auto openGeneration = TailorUI::GetSingleton().OpenGeneration();
        SKSE::GetTaskInterface()->AddTask([this, generation, openGeneration, reason, message = std::move(message)] {
            auto& ui = TailorUI::GetSingleton();
            {
                std::scoped_lock lock(_mutex);
                if (!_policy.IsActive() || !_policy.Accepts(generation)) return;
                if (ui.OpenGeneration() != openGeneration) {
                    _closeQueued = false;
                    return;
                }
            }
            logger::info("Tailor preview stopped; Tailor stays open: generation={}, reason={}",
                generation, static_cast<unsigned>(reason));
            // Every owned change is put back as on a close, first person and drawn weapons included.
            End(reason);
            ShowUnavailable(message);
        });
    }

    void TailorPreviewSession::ShowUnavailable(std::string message)
    {
        {
            std::scoped_lock lock(_mutex);
            if (_policy.IsActive()) return;
            SetStatus(false, std::move(message));
            _statusDirty = false;
        }
        TailorUI::GetSingleton().SendPreviewState();
    }

    void TailorPreviewSession::SetOrbit(float yaw, std::uint64_t sequence)
    {
        std::scoped_lock lock(_mutex);
        if (_policy.IsActive()) _orbit.Set(yaw, sequence);
        // Keep the settled pivot while orbiting; animated head bounds would
        // otherwise make the camera bob or zoom on each input packet.
    }

    void TailorPreviewSession::SetStatus(bool ready, std::string message)
    {
        if (_ready == ready && _statusMessage == message) return;
        _ready = ready;
        _statusMessage = std::move(message);
        _statusDirty = true;
    }
    bool TailorPreviewSession::IsActive() const noexcept
    {
        std::scoped_lock lock(_mutex);
        return _policy.IsActive();
    }
    std::uint64_t TailorPreviewSession::Generation() const noexcept
    {
        std::scoped_lock lock(_mutex);
        return _policy.Generation();
    }
    bool TailorPreviewSession::IsReady() const noexcept
    {
        std::scoped_lock lock(_mutex);
        return _ready;
    }
    std::string TailorPreviewSession::StatusMessage() const
    {
        std::scoped_lock lock(_mutex);
        return _statusMessage;
    }
    bool TailorPreviewSession::AcquireCamera(RE::Actor* a_actor)
    {
        auto* camera = RE::PlayerCamera::GetSingleton();
        auto* worldCamera = RE::Main::WorldRootCamera();
        if (!camera || !camera->currentState || !worldCamera ||
            (!camera->IsInFirstPerson() && !camera->IsInThirdPerson()) ||
            !IsFinite(worldCamera->world.translate)) {
            logger::warn(
                "Tailor preview camera declined: current state is not ordinary first/third person");
            return false;
        }

        auto* freeState = static_cast<RE::FreeCameraState*>(
            camera->GetRuntimeData().cameraStates[RE::CameraState::kFree].get());
        if (!freeState) {
            logger::warn("Tailor preview camera declined: FreeCameraState unavailable");
            return false;
        }

        _savedCameraState = camera->currentState;
        _freeCameraState = freeState;
        _savedFreeTranslation = freeState->translation;
        _savedFreeRotation = freeState->rotation;
        _savedFreeZUpDown = freeState->zUpDown;
        _savedFreeVerticalDirection = freeState->verticalDirection;
        _savedFreeLockToZPlane = freeState->lockToZPlane;
        _savedFreeInputEnabled = freeState->IsInputEventHandlingEnabled();
        _savedFOV = camera->GetRuntimeData2().worldFOV;
        _initialCameraPosition = worldCamera->world.translate;

        tailorStartsFreeCamera.store(true);
        ToggleFreeCameraKeepingControls(*camera, RE::ControlMap::GetSingleton());
        tailorStartsFreeCamera.store(false);
        if (camera->currentState.get() != freeState) {
            logger::warn("Tailor preview camera declined: free-camera transition failed");
            freeState->translation = _savedFreeTranslation;
            freeState->rotation = _savedFreeRotation;
            freeState->zUpDown = _savedFreeZUpDown;
            freeState->verticalDirection = _savedFreeVerticalDirection;
            freeState->lockToZPlane = _savedFreeLockToZPlane;
            freeState->SetInputEventHandlingEnabled(_savedFreeInputEnabled);
            if (_savedCameraState && camera->currentState.get() != _savedCameraState.get()) {
                camera->SetState(_savedCameraState.get());
            }
            camera->GetRuntimeData2().worldFOV = _savedFOV;
            _freeCameraState = nullptr;
            _savedCameraState.reset();
            return false;
        }

        freeState->SetInputEventHandlingEnabled(false);
        freeState->zUpDown = {};
        freeState->verticalDirection = 0;
        freeState->lockToZPlane = false;
        _policy.Acquire(Ownership::Camera);

        return CalculateFraming(a_actor) && ApplyCamera();
    }

    void TailorPreviewSession::ReleaseCamera() noexcept
    {
        auto* camera = RE::PlayerCamera::GetSingleton();
        auto* freeState = _freeCameraState;
        const bool cameraOwned = _policy.Owns(Ownership::Camera);
        const bool stillOwned = camera && cameraOwned && camera->currentState.get() == freeState;

        if (freeState && cameraOwned) {
            if (stillOwned || !_cameraApplied) {
                freeState->translation = _savedFreeTranslation;
                freeState->rotation = _savedFreeRotation;
                freeState->zUpDown = _savedFreeZUpDown;
                freeState->verticalDirection = _savedFreeVerticalDirection;
                freeState->lockToZPlane = _savedFreeLockToZPlane;
                freeState->SetInputEventHandlingEnabled(_savedFreeInputEnabled);
            } else {
                int restored = 0;
                int skipped = 0;
                if (NearlyEqual(freeState->translation, _stagedTranslation)) {
                    freeState->translation = _savedFreeTranslation;
                    ++restored;
                } else {
                    ++skipped;
                }
                if (NearlyEqual(freeState->rotation, _stagedRotation)) {
                    freeState->rotation = _savedFreeRotation;
                    ++restored;
                } else {
                    ++skipped;
                }
                const RE::BSTPoint2<float> zero{};
                if (NearlyEqual(freeState->zUpDown, zero)) {
                    freeState->zUpDown = _savedFreeZUpDown;
                    ++restored;
                } else {
                    ++skipped;
                }
                if (freeState->verticalDirection == 0) {
                    freeState->verticalDirection = _savedFreeVerticalDirection;
                    ++restored;
                } else {
                    ++skipped;
                }
                if (!freeState->lockToZPlane) {
                    freeState->lockToZPlane = _savedFreeLockToZPlane;
                    ++restored;
                } else {
                    ++skipped;
                }
                if (!freeState->IsInputEventHandlingEnabled()) {
                    freeState->SetInputEventHandlingEnabled(_savedFreeInputEnabled);
                    ++restored;
                } else {
                    ++skipped;
                }
                logger::warn(
                    "Tailor preview camera ownership was taken externally; restored {} dormant field(s), skipped {} changed field(s)",
                    restored, skipped);
            }
        }

        if (stillOwned) {
            ToggleFreeCameraKeepingControls(*camera, RE::ControlMap::GetSingleton());
            if (_savedCameraState && camera->currentState.get() != _savedCameraState.get()) {
                camera->SetState(_savedCameraState.get());
            }
        }
        if (camera && cameraOwned && camera->IsInFreeCameraMode()) {
            logger::warn("Tailor preview: the camera is still free after the release: {}", DescribeCameraState(camera));
        }

        if (camera && _cameraApplied) {
            auto& fov = camera->GetRuntimeData2().worldFOV;
            if (NearlyEqual(fov, kStageFOV, 0.01f)) {
                fov = _savedFOV;
                camera->Update();
            } else {
                logger::warn("Tailor preview FOV changed externally; restore skipped");
            }
        }

        // Also cancel a request that has not yet acquired a lease or a free camera.
        SmoothCamCompat::GetSingleton().ReleaseCameraControl();

        _savedCameraState.reset();
        _freeCameraState = nullptr;
        _cameraApplied = false;
        _framingValid = false;
    }

    bool TailorPreviewSession::CalculateFraming(RE::Actor* a_actor)
    {
        auto* root = a_actor ? a_actor->Get3D(false) : nullptr;
        if (!a_actor || !root || !_viewport.IsValid() || !IsFinite(_initialCameraPosition)) {
            return false;
        }

        const auto screen = RE::BSGraphics::Renderer::GetScreenSize();
        if (screen.width < 320 || screen.height < 240) {
            return false;
        }

        const RE::NiPoint3 feet = a_actor->GetPosition();
        RE::NiPoint3 head{};
        bool haveHead = false;
        if (auto* headNode = root->GetObjectByName(RE::BSFixedString("NPC Head [Head]"))) {
            head = headNode->world.translate;
            haveHead = IsFinite(head) && head.z > feet.z + 40.0f && head.z < feet.z + 280.0f;
        }

        const float height = haveHead ?
            std::clamp(head.z - feet.z, 80.0f, 260.0f) :
            std::clamp(root->worldBound.radius * 1.45f, 90.0f, 230.0f);
        const auto envelope = CalculateFramingEnvelope(height, _viewport.hairMode);
        RE::NiPoint3 center{
            haveHead ? (_viewport.hairMode ? head.x : (feet.x + head.x) * 0.5f) : root->worldBound.center.x,
            haveHead ? (_viewport.hairMode ? head.y : (feet.y + head.y) * 0.5f) : root->worldBound.center.y,
            feet.z + envelope.centerFromFeet
        };
        if (!IsFinite(center)) {
            return false;
        }

        if (std::abs(_baseApproach.x) < 0.0001f &&
            std::abs(_baseApproach.y) < 0.0001f) {
            const float heading = a_actor->GetAngleZ();
            const RE::NiPoint3 approach{std::sin(heading), std::cos(heading), 0.0f};
            const float approachLength = 1.0f;
            _baseApproach = approach / approachLength;
        }

        const float aspect = static_cast<float>(screen.width) / static_cast<float>(screen.height);
        const float tanHalfHorizontal = std::tan(kStageFOV * 0.5f * kPi / 180.0f);
        const float tanHalfVertical = tanHalfHorizontal / (std::max)(aspect, 0.1f);
        const auto fit = FitViewport(_viewport.x, _viewport.y, _viewport.width, _viewport.height,
            envelope.halfWidth, envelope.halfHeight, tanHalfHorizontal, tanHalfVertical);
        _framingCenter = center;
        _framedFeet = feet;
        _framingDistance = fit.distance;
        _framingFit = fit;
        _framingValid = std::isfinite(fit.distance) && std::isfinite(fit.lateral) &&
            std::isfinite(fit.vertical) && std::isfinite(fit.yawOffset);
        return _framingValid;
    }

    bool TailorPreviewSession::ApplyCamera()
    {
        auto* camera = RE::PlayerCamera::GetSingleton();
        auto* freeState = _freeCameraState;
        if (!camera || !freeState || camera->currentState.get() != freeState) {
            return false;
        }

        const auto orbit = PlaceOrbitCamera(std::atan2(_baseApproach.x, _baseApproach.y),
            _orbit.Yaw(), _framingFit);
        _cameraApproach = {std::sin(orbit.heading), std::cos(orbit.heading), 0.0f};
        _stagedTranslation = _framingCenter + RE::NiPoint3{orbit.x, orbit.y, orbit.z};
        _stagedRotation = {0.0f, std::atan2(-_cameraApproach.x, -_cameraApproach.y)};
        if (!IsFinite(_stagedTranslation) || !std::isfinite(_stagedRotation.y)) return false;

        freeState->translation = _stagedTranslation;
        freeState->rotation = _stagedRotation;
        freeState->zUpDown = {};
        freeState->verticalDirection = 0;
        freeState->lockToZPlane = false;
        freeState->SetInputEventHandlingEnabled(false);
        camera->GetRuntimeData2().worldFOV = kStageFOV;
        _cameraApplied = true;
        camera->Update();
        return camera->currentState.get() == freeState;
    }

}

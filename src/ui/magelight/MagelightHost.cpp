#include "ui/magelight/MagelightHost.h"
#include "ui/magelight/HostPolicy.h"
#include "ui/magelight/MagelightUI_API.h"
#include "ui/TailorUI.h"
#include "Preferences.h"
#include "PreferenceStore.h"
#include "Settings.h"
#include "plugin.h"

#include "RE/R/Renderer.h"

#include <algorithm>
#include <array>
#include <cctype>
#include <cmath>
#include <exception>
#include <filesystem>
#include <format>
#include <memory>
#include <string>
#include <vector>

namespace Tailor::Magelight
{
    namespace
    {
        // The page's actions, each registered as a Magelight JS listener. tests/MagelightHostContractTests.mjs keeps
        // this list equal to the action contract; the name doubles as the listener's user pointer (static storage).
        constexpr std::array<const char*, 79> kActions = {
            "tailorSelectCategory", "tailorCycleNext", "tailorCyclePrev", "tailorCycleToIndex", "tailorConfirmCycle",
            "tailorCancelCycle", "tailorResetOutfit", "tailorRequestTransferData", "tailorExportOutfits",
            "tailorImportOutfits", "tailorRequestOutfits", "tailorAddOutfitToCategory", "tailorRemoveOutfitFromCategory",
            "tailorRequestCategoryOutfits", "tailorDeleteOutfit", "tailorCheckOutfitUsage", "tailorRequestArmorPlugins",
            "tailorRequestArmorForPlugin", "tailorEquipArmorItem", "tailorUnequipArmorItem", "tailorBeginCreateOutfit",
            "tailorSaveOutfit", "tailorCancelCreateOutfit", "tailorClose", "tailorRequestOutfitData",
            "tailorPreviewOutfit", "tailorUpdateOutfit", "tailorRequestAllCategories", "tailorAddCategory",
            "tailorRenameCategory", "tailorDeleteCategory", "tailorRequestBlacklist", "tailorBlacklistPlugin",
            "tailorUnblacklistPlugin", "tailorClearBlacklist", "tailorRequestSituations",
            "tailorSetAdventuringArmorType", "tailorConfirmSituationCycle", "tailorClearSituation",
            "tailorClearAllSituations", "tailorToggleSituationRandom", "tailorCopyOutfit", "tailorSetOutfitSex",
            "wiggySelectCategory", "wiggyCycleNext", "wiggyCyclePrev", "wiggyCycleToIndex", "wiggyConfirmCycle",
            "wiggyCancelCycle", "wiggyResetWig", "wiggyRequestMods", "wiggyAddWig", "wiggyRemoveWig", "wiggyMoveWig",
            "wiggyPreviewWig", "wiggyEndPreview", "wiggyRequestBlacklist", "wiggyBlacklistPlugin",
            "wiggyUnblacklistPlugin", "wiggyClearBlacklist", "wiggyOpenHairColor", "wiggyApplyHairColor",
            "wiggyConfirmHairColor", "wiggyResetHairColor", "wiggyCloseHairColor", "wiggyAddCustomColor",
            "wiggyDeleteCustomColor", "wiggyRequestWigSituations", "wiggyConfirmSituationCycle",
            "wiggyClearWigSituation", "wiggyClearAllWigSituations", "tailorPreviewViewport", "tailorPreviewRotate",
            "tailorSwitchTarget", "tailorSetSetting", "tailorSetHotkey", "tailorRequestPackArmor", "tailorTakePackItem",
            "tailorReturnPackItem"
        };

        std::filesystem::path TailorMagelightDir()
        {
            std::vector<wchar_t> buf(MAX_PATH);
            for (;;) {
                const DWORD len = ::GetModuleFileNameW(nullptr, buf.data(), static_cast<DWORD>(buf.size()));
                if (len == 0) return {};
                if (len < buf.size() - 1) {
                    return std::filesystem::path(std::wstring_view(buf.data(), len)).parent_path() /
                        L"Data" / L"Magelight" / L"Tailor";
                }
                if (buf.size() >= 32768) return {};
                buf.resize(std::min<std::size_t>(buf.size() * 2, 32768));
            }
        }

        // The page lives in Magelight's mod tree, Data/Magelight/Tailor/, resolved from the game's executable: the
        // working directory is not to be trusted.
        std::string PagePath()
        {
            const auto dir = TailorMagelightDir();
            if (dir.empty()) return {};
            const auto page = dir / L"index.html";
            std::error_code error;
            if (!std::filesystem::is_regular_file(page, error) || error) return {};
            const auto utf8 = page.u8string();
            return std::string(utf8.begin(), utf8.end());
        }

        std::string LauncherIconPath()
        {
            const auto dir = TailorMagelightDir();
            if (dir.empty()) return {};
            std::error_code error;
            const auto placard = dir / L"icon.png";
            if (std::filesystem::is_regular_file(placard, error) && !error) {
                const auto utf8 = placard.u8string();
                return std::string(utf8.begin(), utf8.end());
            }
            error.clear();
            const auto fallback = dir / L"icons" / L"outfits-48.png";
            if (!std::filesystem::is_regular_file(fallback, error) || error) return {};
            const auto utf8 = fallback.u8string();
            return std::string(utf8.begin(), utf8.end());
        }

        // The open menus that pause the game, by name, for a log line: one over the page is what refuses an open.
        std::string PausingMenus()
        {
            std::string names;
            if (auto* ui = RE::UI::GetSingleton()) {
                for (const auto& entry : ui->menuMap) {
                    if (!entry.second.menu || !entry.second.menu->PausesGame()) continue;
                    if (!names.empty()) names += ", ";
                    names += entry.first.c_str() ? entry.first.c_str() : "?";
                }
            }
            return names.empty() ? "a menu" : names;
        }

        // A page action copied off Magelight's render thread for the game thread, with the open generation the page
        // was shown at the time: an action from before a close or a target switch is dropped by Dispatch.
        struct Command
        {
            const char* name;
            std::string payload;
            std::uint64_t generation;
        };
    }

    MagelightHost& MagelightHost::GetSingleton()
    {
        static MagelightHost host;
        return host;
    }

    void MagelightHost::Initialize()
    {
        if (_magelight) return;
        const auto* api = MAGELIGHT_API::RequestApi4();
        if (!api) {
            logger::warn("MagelightHost: Magelight UI is not loaded; Tailor's menu cannot open");
            return;
        }
        if (api->hostVersionNumber < kMinHostVersion) {
            logger::warn("MagelightHost: Magelight UI {} is older than 1.6.0; Tailor's menu cannot open", api->hostVersion);
            return;
        }
        const auto page = PagePath();
        if (page.empty()) {
            logger::error("MagelightHost: Data/Magelight/Tailor/index.html is missing; reinstall Tailor");
            return;
        }

        MAGELIGHT_API::ModDesc mod{};
        mod.size = sizeof(mod);
        mod.modId = "Tailor";
        mod.displayName = "Tailor";
        mod.modVersion = MAGELIGHT_API::PackVersion(Plugin::VERSION.major(), Plugin::VERSION.minor(), Plugin::VERSION.patch());
        mod.minHostVersion = kMinHostVersion;
        mod.callbackThread = MAGELIGHT_API::CallbackThread::GameThread;
        mod.onEvent = &MagelightHost::OnHostEvent;
        MAGELIGHT_API::ModId modId = 0;
        if (const auto registered = api->RegisterMod(&mod, &modId); registered != MAGELIGHT_API::Result::Ok) {
            logger::error("MagelightHost: Magelight refused to register Tailor ({})", static_cast<std::int32_t>(registered));
            return;
        }

        MAGELIGHT_API::ViewDesc desc{};
        desc.size = sizeof(desc);
        desc.name = "main";
        desc.htmlPath = page.c_str();
        desc.fullscreen = true;
        desc.layer = MAGELIGHT_API::Layer::Panel;
        MAGELIGHT_API::ViewId view = 0;
        if (const auto created = api->CreateViewEx(modId, &desc, &view); created != MAGELIGHT_API::Result::Ok) {
            logger::error("MagelightHost: Magelight could not create Tailor's view ({}): {}",
                static_cast<std::int32_t>(created), api->GetLastErrorMessage(modId));
            api->UnregisterMod(modId);
            return;
        }
        _magelight = api;
        _mod = modId;
        _view = view;

        for (const auto* name : kActions) {
            if (api->RegisterJSListenerEx(view, name, &MagelightHost::OnListener, const_cast<char*>(name)) != MAGELIGHT_API::Result::Ok)
                logger::error("MagelightHost: Magelight refused listener {}: {}", name, api->GetLastErrorMessage(modId));
        }
        // The page closes its menus and modals on Escape and walks back page by page before it sends tailorClose; a
        // gamepad's B reaches it the same way.
        api->SetEscapeCapture(view, true);
        // Painted while hidden, so the first open composites a finished page instead of painting it in that frame.
        if (api->QueryCapability("prepaint") == 1) api->SetViewPrepaint(view, true);
        // Register Tailor in Magelight 1.11+'s built-in mod list (PageUp by default) so players can open Tailor
        // without assigning a dedicated hotkey. The open callback runs on the game thread after the list closes.
        if (api->hostVersionNumber >= MAGELIGHT_API::PackVersion(1, 11, 0) && api->SetViewLauncherEntry) {
            const auto icon = LauncherIconPath();
            MAGELIGHT_API::LauncherEntryDesc launcher{};
            launcher.size = sizeof(launcher);
            launcher.flags = 0;
            launcher.title = "Outfit & Wig Manager";
            launcher.iconPath = icon.empty() ? nullptr : icon.c_str();
            launcher.open = &MagelightHost::OnLauncherOpen;
            launcher.user = this;
            if (const auto listed = api->SetViewLauncherEntry(view, &launcher);
                listed != MAGELIGHT_API::Result::Ok) {
                logger::warn("MagelightHost: Magelight refused Tailor's mod list entry ({}): {}",
                    static_cast<std::int32_t>(listed), api->GetLastErrorMessage(modId));
            }
        }
        // The pad is the page's while Tailor is open, so no engine menu opens over the unpaused page (as
        // kDisablePauseMenu kept the Journal out before). [Controller] Enabled=1 is Magelight's navigation style: the
        // page gets the actions and moves its own focus (view/js/pad.js), with the INI's bindings as the config.
        // Enabled=0 types the pad as keys (A Enter, B Escape, the d-pad and the left stick the arrows, the right stick
        // the wheel), which the page answers as it answers a keyboard.
        if (api->hostVersionNumber >= MAGELIGHT_API::PackVersion(1, 6, 0) && api->QueryCapability("gamepad") == 1) {
            const auto& settings = Settings::GetSingleton();
            const auto bindings = MakeGamepadBindings(settings.GetControllerBindingNames());
            if (!bindings.problem.empty()) logger::warn("MagelightHost: [Controller] bindings: {}", bindings.problem);
            MAGELIGHT_API::GamepadConfig pad{};
            pad.size = sizeof(pad);
            pad.enabled = true;
            pad.style = settings.GetControllerEnabled() ? MAGELIGHT_API::kGamepadStyleNavigation : MAGELIGHT_API::kGamepadStyleKeys;
            pad.allowCursor = true;
            std::copy(bindings.slots.begin(), bindings.slots.end(), pad.bindings);
            auto result = api->SetViewGamepad(view, &pad);
            const bool named = std::any_of(bindings.slots.begin(), bindings.slots.end(), [](std::uint8_t slot) { return slot != 0; });
            if (result == MAGELIGHT_API::Result::InvalidArgument && named) {
                // A binding set the host will not take: the pad is still the page's, with Magelight's defaults.
                logger::warn("MagelightHost: Magelight refused the [Controller] bindings ({}); its defaults are used",
                    api->GetLastErrorMessage(modId));
                std::fill(std::begin(pad.bindings), std::end(pad.bindings), std::uint8_t{0});
                result = api->SetViewGamepad(view, &pad);
            }
            if (result != MAGELIGHT_API::Result::Ok)
                logger::warn("MagelightHost: Magelight refused the gamepad ({}): {}", static_cast<std::int32_t>(result),
                    api->GetLastErrorMessage(modId));
            else
                logger::info("MagelightHost: the pad is the page's in the {} style",
                    pad.style == MAGELIGHT_API::kGamepadStyleNavigation ? "navigation" : "keys");
        }
        TailorUI::GetSingleton().SyncThemeToHost();
        logger::info("MagelightHost: using Magelight UI {} ({})", api->hostVersion, page);
    }

    bool MagelightHost::HasHost() const
    {
        return _magelight && !_renderDead && !_pageFailed;
    }

    bool MagelightHost::CanOpen() const
    {
        if (!HasHost()) return false;
        if (_desired) return true;
        auto* ui = RE::UI::GetSingleton();
        auto* player = RE::PlayerCharacter::GetSingleton();
        if (!ui || !player || !player->Is3DLoaded() || ui->GameIsPaused() ||
            ui->IsMenuOpen(RE::MainMenu::MENU_NAME) || ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME)) return false;
        return true;
    }

    std::string MagelightHost::OpenProblem() const
    {
        if (!HasHost()) return "no usable Magelight host";
        auto* ui = RE::UI::GetSingleton();
        auto* player = RE::PlayerCharacter::GetSingleton();
        if (!ui || !player) return "the game is not up yet";
        if (!player->Is3DLoaded()) return "the player is not loaded yet";
        if (ui->IsMenuOpen(RE::MainMenu::MENU_NAME) || ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME))
            return "the main menu or a loading screen is open";
        if (ui->GameIsPaused()) return std::format("the game is paused by {}", PausingMenus());
        return "no reason found";
    }

    bool MagelightHost::RequestOpen()
    {
        if (!CanOpen()) {
            // The hotkey asks CanOpen before it logs an activation; the power and the API do not, so the refusal is
            // said here, or Tailor.log ends at "lesser power open" with nothing shown.
            logger::info("MagelightHost: the menu cannot open now: {}", OpenProblem());
            return false;
        }
        if (_desired) return true;
        if (!_magelight->IsViewValid(_view)) {
            logger::warn("MagelightHost: Tailor's view is gone; cannot open");
            return false;
        }
        _desired = true;
        ApplyScrollStep();
        _magelight->ShowView(_view, true);
        // Unpaused, so the preview animates. No text-entry gate for the session: Magelight types the page from the
        // window's own messages, and a session-long gate left wheel zoom off after a preview (c4e03cd, 52765f6).
        const auto requested = _magelight->RequestUIMode(_view, MAGELIGHT_API::kUIModeFlagNoTextEntry);
        if (requested == MAGELIGHT_API::Result::Ok) return true;
        _desired = false;
        _magelight->ShowView(_view, false);
        if (requested == MAGELIGHT_API::Result::Busy)
            logger::info("MagelightHost: another Magelight page holds the cursor; Tailor stays closed");
        else
            logger::warn("MagelightHost: Magelight refused the menu ({}): {}", static_cast<std::int32_t>(requested),
                _magelight->GetLastErrorMessage(_mod));
        return false;
    }

    void MagelightHost::ApplyScrollStep()
    {
        if (!_magelight || !_view) return;
        const auto screen = RE::BSGraphics::Renderer::GetScreenSize();
        const int scale = PreferenceStore::GetSingleton().Get().uiScale;
        const int step = WheelStep(static_cast<int>(screen.width), static_cast<int>(screen.height), scale);
        if (step == _scrollStep) return;
        if (const auto result = _magelight->SetScrollStep(_view, step); result != MAGELIGHT_API::Result::Ok) {
            logger::warn("MagelightHost: Magelight refused the wheel step {} ({}): {}", step, static_cast<std::int32_t>(result),
                _magelight->GetLastErrorMessage(_mod));
            return;
        }
        _scrollStep = step;
        logger::info("MagelightHost: the wheel scrolls {} px a notch ({}x{} at {}%)", step, screen.width, screen.height, scale);
    }

    void MagelightHost::InvokeTheme(std::string_view themeId, bool fromLodestar, float lodestarScale)
    {
        if (!_magelight || !_view) return;
        std::string clean;
        clean.reserve(themeId.size());
        for (unsigned char ch : themeId) {
            if (std::isalnum(ch) || ch == '-' || ch == '_')
                clean.push_back(static_cast<char>(std::tolower(ch)));
        }
        if (clean.empty()) clean = std::string(Tailor::kDefaultTheme);
        const float safeScale = (std::isfinite(lodestarScale) && lodestarScale > 0.0f)
            ? std::clamp(lodestarScale, 0.5f, 1.5f)
            : 0.8f;
        const auto js = std::format(
            "window.tailorApplyTheme && window.tailorApplyTheme('{}', {}, {:.3f});",
            clean, fromLodestar ? "true" : "false", safeScale);
        _magelight->InvokeJS(_view, js.c_str());
    }

    void MagelightHost::ApplyCursorTint(std::string_view themeId)
    {
        using namespace MAGELIGHT_API;
        if (!_magelight || !_view) return;
        if (_magelight->hostVersionNumber < PackVersion(0, 31, 1) ||
            _magelight->QueryCapability("cursortint") != 1)
            return;
        CursorTint tint{};
        tint.size = sizeof(tint);
        if (themeId == "regal") {
            tint.lit   = 0xFFF3EDE2u;
            tint.shade = 0xFF98A1AEu;
            tint.ink   = 0xFF050506u;
            tint.glow  = 0xFFCED6E2u;
            tint.ibeam = 0xFFF6F1E8u;
        } else if (themeId == "obsidian") {
            tint.lit   = 0xFFFFFFFFu;
            tint.shade = 0xFF8C8C8Cu;
            tint.ink   = 0xFF000000u;
            tint.glow  = 0xFFECEDEFu;
            tint.ibeam = 0xFFFFFFFFu;
        } else if (themeId == "frost") {
            tint.lit   = 0xFFF4F8FCu;
            tint.shade = 0xFF6FA8D6u;
            tint.ink   = 0xFF06080Bu;
            tint.glow  = 0xFFA9D4F5u;
            tint.ibeam = 0xFFFFFFFFu;
        } else if (themeId == "ostim") {
            tint.lit   = 0xFFFFD8DFu;
            tint.shade = 0xFF779ECBu;
            tint.ink   = 0xFF09080Du;
            tint.glow  = 0xFFFFB6C1u;
            tint.ibeam = 0xFFFFF6F8u;
        } else {
            // Default "skyrim" (Lodestar) palette.
            tint.lit   = 0xFFEEF3F9u;
            tint.shade = 0xFF6FA8D6u;
            tint.ink   = 0xFF07080Au;
            tint.glow  = 0xFFA9D4F5u;
            tint.ibeam = 0xFFFFFFFFu;
        }
        _magelight->SetViewCursorTint(_view, &tint);
    }

    void MagelightHost::RequestClose()
    {
        const bool wanted = _desired.exchange(false);
        const bool held = _uiMode.exchange(false);
        if (_magelight && (wanted || held)) {
            // Withdraw an entry the host has not run yet; release one it has.
            if (_magelight->CancelUIModeRequest(_mod) != MAGELIGHT_API::Result::Ok) _magelight->ReleaseUIMode(_mod);
            _magelight->ShowView(_view, false);
        }
        if (_hud) _hud->SetVisible(_hudVisible);
        _hud = nullptr;
    }

    bool MagelightHost::HasFocus() const
    {
        if (!_uiMode.load()) return false;
        // A pausing menu over the page (a message box, say) is lost focus too, as it was for the ImGui host.
        // Do not check GetForegroundWindow here: Magelight keeps UI mode intact while the game is minimized or
        // unfocused, so Tailor should stay open when the player minimizes and restores the game.
        if (auto* ui = RE::UI::GetSingleton(); ui && ui->GameIsPaused()) return false;
        return true;
    }

    std::string MagelightHost::FocusProblem() const
    {
        if (!_uiMode.load()) return "Magelight has not entered UI mode on Tailor's view";
        if (auto* ui = RE::UI::GetSingleton(); ui && ui->GameIsPaused()) return std::format("the game is paused by {}", PausingMenus());
        return {};
    }

    void MagelightHost::Publish(std::string topic, nlohmann::json value)
    {
        if (!_magelight) {
            logger::warn("MagelightHost: no host for topic {}", topic);
            return;
        }
        if (topic == "tailorSetPreviewOpenGeneration" && value.is_number_unsigned()) _generation = value.get<std::uint64_t>();
        const auto text = SerializeTopic(value);
        _magelight->InteropCall(_view, topic.c_str(), text.c_str());
    }

    void MagelightHost::OnListener(std::uint64_t, const char* argument, void* user)
    {
        // Render thread, inside the frame: copy the argument and let the host post it to the game thread. Posting to
        // SKSE's task queue from here can hang.
        try {
            auto& host = GetSingleton();
            const auto* name = static_cast<const char*>(user);
            auto command = std::make_unique<Command>(Command{name, argument ? argument : "", host._generation.load()});
            const auto* api = host._magelight;
            if (api && api->PostGameTask(&MagelightHost::RunCommand, command.get()) == MAGELIGHT_API::Result::Ok)
                command.release();
            else
                logger::warn("MagelightHost: could not post page action {}", name ? name : "?");
        } catch (const std::exception& e) {
            logger::error("MagelightHost: uncaught exception in page listener: {}", e.what());
        } catch (...) {
            logger::error("MagelightHost: unknown exception in page listener");
        }
    }

    void MagelightHost::RunCommand(void* user)
    {
        const std::unique_ptr<Command> command(static_cast<Command*>(user));
        try {
            if (command && command->name) {
                TailorUI::GetSingleton().Dispatch(command->name, std::move(command->payload), command->generation);
            }
        } catch (const std::exception& e) {
            logger::error("MagelightHost: uncaught exception running page action: {}", e.what());
        } catch (...) {
            logger::error("MagelightHost: unknown exception running page action");
        }
    }

    void MagelightHost::OnHostEvent(const MAGELIGHT_API::EventData* event, void*)
    {
        try {
            if (event) GetSingleton().OnEvent(event);
        } catch (const std::exception& e) {
            logger::error("MagelightHost: uncaught exception in host event: {}", e.what());
        } catch (...) {
            logger::error("MagelightHost: unknown exception in host event");
        }
    }

    void MagelightHost::OnLauncherOpen(std::uint64_t view, void* user)
    {
        try {
            auto* self = static_cast<MagelightHost*>(user);
            if (!self || view != self->_view) return;
            logger::info("Tailor activation: Magelight mod list");
            TailorUI::GetSingleton().Open();
        } catch (const std::exception& e) {
            logger::error("MagelightHost: uncaught exception in launcher open: {}", e.what());
        } catch (...) {
            logger::error("MagelightHost: unknown exception in launcher open");
        }
    }

    // Game thread (ModDesc.callbackThread).
    void MagelightHost::OnEvent(const MAGELIGHT_API::EventData* event)
    {
        using MAGELIGHT_API::Event;
        auto& ui = TailorUI::GetSingleton();
        switch (event->type) {
        case Event::RenderDead:
            // Not view-specific: Magelight turned its overlay off for the session.
            _renderDead = true;
            logger::error("MagelightHost: Magelight turned its overlay off for this session; Tailor's menu cannot open");
            if (ui.IsOpen()) ui.CloseForLifecycle(Tailor::Preview::EndReason::FocusLost);
            else RequestClose();
            return;
        default:
            break;
        }
        if (event->view != _view) return;
        // UI mode is over for our view: the close Tailor asked for, or one it did not (the host's toggle key, a save
        // load, a refused or lost entry), which closes Tailor as lost focus.
        const auto uiModeOver = [&] {
            _uiMode = false;
            if (_desired) ui.CloseForLifecycle(Tailor::Preview::EndReason::FocusLost);
            else RequestClose();
        };
        switch (event->type) {
        case Event::ViewDomReady:
            TailorUI::GetSingleton().SyncThemeToHost();
            break;
        case Event::UIModeEntered:
            if (!_desired || !HasHost()) {
                // An entry that lands after Tailor closed or the host died is given back, and the view it showed is
                // hidden again: Magelight's release leaves a view drawn.
                _desired = false;
                _magelight->ReleaseUIMode(_mod);
                _magelight->ShowView(_view, false);
                break;
            }
            _uiMode = true;
            // Magelight leaves the HUD drawing under a page; Tailor's screen has no room for it.
            if (auto* menus = RE::UI::GetSingleton()) {
                if (auto hud = menus->GetMenu(RE::HUDMenu::MENU_NAME); hud && hud->uiMovie && !_hud) {
                    _hud = hud->uiMovie;
                    _hudVisible = _hud->GetVisible();
                    _hud->SetVisible(false);
                }
            }
            ui.OnHostShown();
            // The open was refused after all: a child under the crosshair, headgear still being put back, no focus.
            if (!ui.IsOpen()) RequestClose();
            break;
        case Event::UIModeRefused:
            // Magelight declined the entry on the game thread (Magelight.log says the same). The page was shown for the
            // request, so this line is all Tailor.log has for the flash a player sees.
            logger::warn("MagelightHost: Magelight refused the menu: {}", event->detail && *event->detail ? event->detail : "no reason given");
            uiModeOver();
            break;
        case Event::UIModeExited:
            // The host's toggle key, a save load or a lost race end UI mode too.
            if (_desired && !ui.IsOpen()) logger::warn("MagelightHost: UI mode ended before Tailor opened");
            uiModeOver();
            break;
        case Event::ConsoleMessage: {
            const char* detail = event->detail ? event->detail : "";
            if (event->x == 1) logger::warn("Tailor page: {}", detail);
            if (event->x == 2) {
                logger::error("Tailor page: {} (line {})", detail, event->y);
                // The screen may be left waiting for an answer it cannot get: close, then say so once the HUD is back.
                if (ui.IsOpen()) {
                    ui.CloseForLifecycle(Tailor::Preview::EndReason::FocusLost);
                    RE::SendHUDMessage::ShowHUDMessage(TailorUI::kClosedAfterError);
                }
            }
            break;
        }
        case Event::ViewLoadFailed:
            logger::error("MagelightHost: Magelight could not load Tailor's page: {}", event->detail ? event->detail : "");
            _pageFailed = true;
            if (ui.IsOpen()) ui.CloseForLifecycle(Tailor::Preview::EndReason::FocusLost);
            else RequestClose();
            break;
        default:
            break;
        }
    }
}

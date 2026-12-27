#include "pch.h"

#include "keyhandler/HotkeyBinding.h"
#include "TailorAPI.h"
#include "ui/TailorUI.h"
#include "ui/magelight/MagelightHost.h"

#include <Windows.h>

namespace Tailor::Hotkey
{
    Binding& Binding::GetSingleton()
    {
        static Binding binding;
        return binding;
    }

    void Binding::Bind(std::uint32_t modifierScan, std::uint32_t activateScan)
    {
        auto* kh = KeyHandler::GetSingleton();
        if (_handle != INVALID_REGISTRATION_HANDLE) {
            kh->Unregister(_handle);
            _handle = INVALID_REGISTRATION_HANDLE;
        }

        if (activateScan == 0) {
            _useModifier = false;
            _modifierVK = 0;
            logger::info("Hotkey: disabled (unbound)");
            return;
        }

        // Poll modifier key state instead of tracking press/release events.
        // Event-based tracking is unreliable: the console, other mods, or Windows
        // can consume the modifier UP event, leaving the flag permanently stuck.
        // GetAsyncKeyState checks the physical key state directly.
        _useModifier = (modifierScan != 0);
        _modifierVK = 0;
        if (_useModifier) {
            // DirectInput uses bit 0x80 for extended keys (Right Ctrl 0x9D, Right Alt 0xB8), while
            // MapVirtualKeyA expects Win32's 0xE000 extended prefix.
            const std::uint32_t winScan = (modifierScan & 0x80u) ? (0xE000u | (modifierScan & 0x7Fu)) : modifierScan;
            _modifierVK = MapVirtualKeyA(winScan, MAPVK_VSC_TO_VK);
            if (_modifierVK == 0) {
                logger::warn("Hotkey: Could not map modifier scan code 0x{:02X} to VK, modifier disabled", modifierScan);
                _useModifier = false;
            } else {
                logger::info("Hotkey: Modifier scan code 0x{:02X} mapped to VK 0x{:02X}", modifierScan, _modifierVK);
            }
        }

        _handle = kh->Register(activateScan, KeyEventType::KEY_DOWN, [this]() {
            // Another plugin (menu manager, hotkey framework) can turn this off at runtime via the exported
            // SetTailorHotkeyEnabled and drive the UI with OpenTailor/CloseTailor instead. While Tailor is open Magelight
            // mutes the keyboard device for everyone but the page, which closes Tailor on the same chord itself.
            if (!TailorAPI::IsHotkeyEnabled()) return;
            if (!TailorUI::GetSingleton().IsOpen() && !Tailor::Magelight::MagelightHost::GetSingleton().CanOpen()) return;
            if (_useModifier && !(GetAsyncKeyState(_modifierVK) & 0x8000)) return;
            logger::info("Tailor activation: keyboard toggle");
            SKSE::GetTaskInterface()->AddTask([]() { TailorUI::GetSingleton().Toggle(); });
        });

        logger::info("Hotkey: bound to modifier 0x{:02X} (VK 0x{:02X}) + key 0x{:02X}", modifierScan, _modifierVK, activateScan);
    }
}

#pragma once

#include <array>
#include <cstdint>
#include <filesystem>
#include <string>

class Settings
{
public:
    static Settings& GetSingleton();

    void Load();

    uint32_t GetModifierKey() const { return _modifierKey; }
    uint32_t GetActivateKey() const { return _activateKey; }
    // Keeps the chord and writes both [Hotkey] values into Tailor.ini; true when both writes succeeded.
    bool SetHotkey(uint32_t modifierScan, uint32_t activateScan);
    bool GetRefreshMorphs() const { return _refreshMorphs; }
    bool GetGrantPower() const { return _grantPower; }
    bool GetControllerEnabled() const { return _controllerEnabled; }
    // The [Controller] controls by action, as the INI writes them (Accept, Cancel, Secondary, Tertiary, PreviousTab,
    // NextTab, ToggleCursor): Magelight's control names, which HostPolicy.h's MakeGamepadBindings turns into
    // GamepadConfig::bindings for the page's view.
    const std::array<std::string, 7>& GetControllerBindingNames() const { return _controllerBindingNames; }

private:
    Settings() = default;

    void CreateDefaultINI(const std::filesystem::path& path) const;

    uint32_t _modifierKey = 0x2A;  // LShift
    uint32_t _activateKey = 0x2D;  // X (Z is the Shout key)
    bool _refreshMorphs = true;
    bool _grantPower = true;
    bool _controllerEnabled = true;
    std::array<std::string, 7> _controllerBindingNames{"South", "East", "West", "North", "LeftShoulder", "RightShoulder", "RightThumb"};
};

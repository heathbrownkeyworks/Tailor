#include "Settings.h"

#include <Windows.h>
#include <algorithm>
#include <filesystem>
#include <fstream>
#include <string_view>
#include <vector>

namespace
{
    std::string PathToUtf8(const std::filesystem::path& path)
    {
        const auto u8 = path.u8string();
        return std::string(u8.begin(), u8.end());
    }

    std::filesystem::path ResolveIniPath()
    {
        std::vector<wchar_t> buf(MAX_PATH);
        for (;;) {
            const DWORD len = ::GetModuleFileNameW(nullptr, buf.data(), static_cast<DWORD>(buf.size()));
            if (len == 0) break;
            if (len < buf.size() - 1) {
                return std::filesystem::path(std::wstring_view(buf.data(), len)).parent_path() /
                    L"Data" / L"SKSE" / L"Plugins" / L"Tailor.ini";
            }
            if (buf.size() >= 32768) break;
            buf.resize(std::min<std::size_t>(buf.size() * 2, 32768));
        }
        std::error_code ec;
        return std::filesystem::absolute(std::filesystem::path(L"Data/SKSE/Plugins/Tailor.ini"), ec);
    }

    std::wstring AsciiToWide(std::string_view text)
    {
        std::wstring out;
        out.reserve(text.size());
        for (const unsigned char c : text) out.push_back(static_cast<wchar_t>(c));
        return out;
    }

    std::string WideToAscii(std::wstring_view text)
    {
        std::string out;
        out.reserve(text.size());
        for (const wchar_t c : text) {
            out.push_back(c < 0x80 ? static_cast<char>(c) : '?');
        }
        return out;
    }
}

Settings& Settings::GetSingleton()
{
    static Settings singleton;
    return singleton;
}

void Settings::Load()
{
    const auto path = ResolveIniPath();

    // Only an INI that is really missing gets the defaults: one Tailor can't check is never written over.
    std::error_code error;
    if (!std::filesystem::exists(path, error) && !error) {
        CreateDefaultINI(path);
    } else if (error) {
        logger::warn("Settings: could not check {} ({}); reading it as it is", PathToUtf8(path), error.message());
    }

    const auto file = path.wstring();

    _modifierKey = static_cast<uint32_t>(
        ::GetPrivateProfileIntW(L"Hotkey", L"ModifierKey", 0x2A, file.c_str()));
    _activateKey = static_cast<uint32_t>(
        ::GetPrivateProfileIntW(L"Hotkey", L"ActivateKey", 0x2D, file.c_str()));

    if (_activateKey == 0) {
        logger::info("Settings: hotkey disabled (ActivateKey=0); open via Magelight mod list or Tailor power");
    }

    _refreshMorphs = ::GetPrivateProfileIntW(L"Compatibility", L"RefreshMorphs", 1, file.c_str()) != 0;

    _grantPower = ::GetPrivateProfileIntW(L"Power", L"GrantPower", 1, file.c_str()) != 0;
    _controllerEnabled = ::GetPrivateProfileIntW(L"Controller", L"Enabled", 1, file.c_str()) != 0;
    wchar_t control[64]{};

    // The controls are read as written; MagelightHost turns them into Magelight's GamepadConfig::bindings (HostPolicy.h,
    // which also says when a set is kept at the defaults). GlyphFamily is retired: the prompt glyphs follow Magelight
    // UI's own setting.
    static constexpr std::array<const wchar_t*, 7> kControllerActions{
        L"Accept", L"Cancel", L"Secondary", L"Tertiary", L"PreviousTab", L"NextTab", L"ToggleCursor"};
    for (std::size_t i = 0; i < kControllerActions.size(); ++i) {
        const auto fallback = AsciiToWide(_controllerBindingNames[i]);
        ::GetPrivateProfileStringW(L"Controller", kControllerActions[i], fallback.c_str(), control,
            static_cast<DWORD>(std::size(control)), file.c_str());
        _controllerBindingNames[i] = WideToAscii(control);
    }
    if (::GetPrivateProfileStringW(L"Controller", L"GlyphFamily", L"", control,
            static_cast<DWORD>(std::size(control)), file.c_str()) > 0)
        logger::info("Settings: [Controller] GlyphFamily is retired; the prompt glyphs follow Magelight UI's setting");

    logger::info("Settings: ModifierKey=0x{:02X}, ActivateKey=0x{:02X}, RefreshMorphs={}, GrantPower={}",
        _modifierKey, _activateKey, _refreshMorphs, _grantPower);
}

bool Settings::SetHotkey(uint32_t modifierScan, uint32_t activateScan)
{
    _modifierKey = modifierScan;
    _activateKey = activateScan;

    const auto path = ResolveIniPath();

    // Only an INI that is really missing gets the defaults first; the two writes then add their values to a whole file.
    std::error_code error;
    if (!std::filesystem::exists(path, error) && !error) {
        CreateDefaultINI(path);
    }

    const auto file = path.wstring();
    const auto modStr = std::to_wstring(modifierScan);
    const auto actStr = std::to_wstring(activateScan);
    const bool first = ::WritePrivateProfileStringW(L"Hotkey", L"ModifierKey", modStr.c_str(), file.c_str()) != FALSE;
    const bool second = ::WritePrivateProfileStringW(L"Hotkey", L"ActivateKey", actStr.c_str(), file.c_str()) != FALSE;
    const bool written = first && second;

    logger::info("Settings: hotkey set to modifier 0x{:02X} + key 0x{:02X}; Tailor.ini {}", modifierScan, activateScan,
        written ? "written" : "not written");
    return written;
}

void Settings::CreateDefaultINI(const std::filesystem::path& path) const
{
    // Never over the player's INI, nor one Tailor can't check.
    std::error_code error;
    const bool missing = !std::filesystem::exists(path, error) && !error;
    if (!missing) {
        logger::warn("Settings: not writing a default INI at {}; one is there, or it can't be checked", PathToUtf8(path));
        return;
    }

    std::ofstream file(path);
    if (!file.is_open()) {
        logger::warn("Settings: Could not create default INI at {}", PathToUtf8(path));
        return;
    }

    file << R"(; Tailor Configuration
; ====================

[Hotkey]
; Hotkey to toggle the Tailor UI open/close.
; Press ModifierKey + ActivateKey together.
; Values are DirectX scan codes (decimal).
;
; Set ModifierKey=0 to use ActivateKey alone (no modifier).
; Set ActivateKey=0 to disable the hotkey (open Tailor from Magelight's mod list or the Tailor power).
;
; Common modifier keys:
;   42  = Left Shift
;   54  = Right Shift
;   29  = Left Ctrl
;   157 = Right Ctrl
;   56  = Left Alt
;   184 = Right Alt
;   0   = None (no modifier)
;
; Common keys:
;   2-11  = 1-0 (number row)
;   16    = Q       30 = A       44 = Z
;   17    = W       31 = S       45 = X
;   18    = E       32 = D       46 = C
;   19    = R       33 = F       47 = V
;   20    = T       34 = G       48 = B
;   21    = Y       35 = H       49 = N
;   22    = U       36 = J       50 = M
;   23    = I       37 = K
;   24    = O       38 = L
;   25    = P
;
; Function keys:
;   59 = F1    63 = F5    67 = F9
;   60 = F2    64 = F6    68 = F10
;   61 = F3    65 = F7    87 = F11
;   62 = F4    66 = F8    88 = F12

; Default: Shift+X (Z is the Shout key)
ModifierKey=42
ActivateKey=45

[Compatibility]
; RefreshMorphs: After applying an outfit, trigger a NiNode update for
; compatible body morph mods such as AutoBody and CBPC. When OBody NG is
; detected, Tailor leaves morph updates to OBody regardless of this setting.
; Set to 0 if you experience visual glitches with RaceMenu overlays.
; Default: 1 (enabled)
RefreshMorphs=1

[Power]
; GrantPower: Grant the "Tailor" Lesser Power (from Tailor.esp) to the player
; on load, so the UI can be opened from the magic/favorites menus.
; On a controller, the power is how to open Tailor.
; Tailor keeps it in Favorites unless Disable Tailor Favorite is on in its Settings.
; Set to 0 if you only want the hotkey.
; Default: 1 (enabled)
GrantPower=1

[Controller]
; Tailor's page is hosted by Magelight UI. While Tailor is open the pad is the
; page's, never the game's, so no engine menu opens over it.
; Enabled=1: full pad navigation. The d-pad and left stick move between the
; controls, A selects, B goes back, LB and RB page the tabs (and step the rack
; in the Dressing Room), X and Y are the prompts shown at the bottom, the right
; stick turns the NPC on the stage (and scrolls where there is no preview), RT
; switches between the NPC and the player, and a right-stick click gives a
; cursor the left stick moves. Prompt glyphs follow Magelight UI's own setting.
; Enabled=0: the pad types as keys instead (A Enter, B Escape, the d-pad and
; left stick the arrows, the right stick scrolls) and the prompts show key names.
; No controller button opens Tailor: use the Tailor power from Favorites.
Enabled=1
; Which button holds which action, by Magelight's control names: DpadUp,
; DpadDown, DpadLeft, DpadRight, Start, Back, LeftThumb, RightThumb,
; LeftShoulder, RightShoulder, South (A), East (B), West (X), North (Y).
; A button holds one action: moving it to another action means rebinding the
; action that had it too, or Magelight keeps every default (Tailor.log says why).
; GlyphFamily is retired: prompt glyphs follow Magelight UI's own setting.
Accept=South
Cancel=East
Secondary=West
Tertiary=North
PreviousTab=LeftShoulder
NextTab=RightShoulder
ToggleCursor=RightThumb
)";

    logger::info("Settings: Created default INI at {}", PathToUtf8(path));
}

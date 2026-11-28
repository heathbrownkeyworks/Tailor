#pragma once

#include <nlohmann/json.hpp>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <format>
#include <string>
#include <string_view>
#include <utility>

// The Magelight host's engine-free rules, so TailorHostPolicyTests can run them without Skyrim.
namespace Tailor::Magelight
{
    // Magelight UI 1.6.0, packed as the host packs its version (MAJOR * 10000 + MINOR * 100 + PATCH).
    inline constexpr std::uint32_t kMinHostVersion = 10600;
    // The HUD message when Tailor is asked to open without a host it can use.
    inline constexpr const char* kNeedsHost = "Tailor's menu needs Magelight UI 1.6 or newer.";

    // The JSON text InteropCall hands the page. Game names arrive raw, so a byte that isn't valid UTF-8 becomes U+FFFD
    // instead of a throw that would end the publish.
    [[nodiscard]] inline std::string SerializeTopic(const nlohmann::json& value)
    {
        return value.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
    }

    // tailorSetSettings.hotkey: the keydown the page closes Tailor on, since Magelight mutes the keyboard device for
    // every other listener while the page holds UI mode. keyCode is the Windows virtual key the page sees.
    struct HotkeyPayload
    {
        int keyCode = 0;
        bool shift = false, ctrl = false, alt = false, enabled = false;
        bool operator==(const HotkeyPayload&) const = default;
    };

    // modifierScan is the INI's DirectInput scancode (0 = none), activateVk the activate key's virtual key. A modifier
    // that isn't Shift, Ctrl or Alt, or an activate key with no virtual key, cannot be matched by the page: the payload
    // comes back disabled, and Escape still closes.
    [[nodiscard]] inline HotkeyPayload MakeHotkey(std::uint32_t modifierScan, int activateVk, bool enabled)
    {
        HotkeyPayload hotkey;
        hotkey.keyCode = activateVk;
        switch (modifierScan) {
        case 0: break;
        case 0x2A: case 0x36: hotkey.shift = true; break;
        case 0x1D: case 0x9D: hotkey.ctrl = true; break;
        case 0x38: case 0xB8: hotkey.alt = true; break;
        default: return hotkey;
        }
        if (activateVk == 0) return hotkey;
        hotkey.enabled = enabled;
        return hotkey;
    }

    [[nodiscard]] inline nlohmann::json ToJson(const HotkeyPayload& hotkey)
    {
        return {{"keyCode", hotkey.keyCode}, {"shift", hotkey.shift}, {"ctrl", hotkey.ctrl}, {"alt", hotkey.alt},
            {"enabled", hotkey.enabled}};
    }

    // The BCP 47 tag for Skyrim's sLanguage:General (ENGLISH, RUSSIAN, ...), as Horde sends it; anything unknown is
    // English. The page sorts its name lists and formats its counts with it.
    [[nodiscard]] inline std::string_view LanguageTag(std::string_view skyrimLanguage)
    {
        constexpr std::array<std::pair<std::string_view, std::string_view>, 9> kLanguages{{
            {"ENGLISH", "en"}, {"FRENCH", "fr"}, {"GERMAN", "de"}, {"ITALIAN", "it"}, {"SPANISH", "es"},
            {"POLISH", "pl"}, {"RUSSIAN", "ru"}, {"JAPANESE", "ja"}, {"CHINESE", "zh"}}};
        const auto upper = [](char c) { return c >= 'a' && c <= 'z' ? static_cast<char>(c - 'a' + 'A') : c; };
        for (const auto& [name, tag] : kLanguages) {
            if (skyrimLanguage.size() != name.size()) continue;
            bool same = true;
            for (std::size_t i = 0; i < name.size() && same; ++i) same = upper(skyrimLanguage[i]) == name[i];
            if (same) return tag;
        }
        return "en";
    }

    // ── The wheel ────────────────────────────────────────────────────────────────────────────────────────────────
    // Magelight scrolls a view 40 window pixels a wheel notch unless told otherwise (SetScrollStep), and the page zooms
    // its 1600x900 stage to the window (view/js/fit.js, zoomFor: the window over the stage, kept between 0.5 and 3,
    // times the interface scale), so a notch moved a third of a 44 px row at 4K. Tailor's step is
    // three rows of the stage at that zoom: the same feel at every resolution and scale. Magelight takes 1..1000.
    inline constexpr double kStageWidth = 1600.0, kStageHeight = 900.0, kMinFitZoom = 0.5, kMaxFitZoom = 3.0;
    inline constexpr int kWheelStagePixels = 132;   // three 44 px rows

    [[nodiscard]] inline double StageZoom(int windowWidth, int windowHeight, int uiScalePercent)
    {
        const double fit = std::clamp(std::min(windowWidth / kStageWidth, windowHeight / kStageHeight), kMinFitZoom, kMaxFitZoom);
        return fit * uiScalePercent / 100.0;
    }

    [[nodiscard]] inline int WheelStep(int windowWidth, int windowHeight, int uiScalePercent)
    {
        const auto step = std::lround(kWheelStagePixels * StageZoom(windowWidth, windowHeight, uiScalePercent));
        return static_cast<int>(std::clamp<long>(step, 1, 1000));
    }

    // ── The pad ──────────────────────────────────────────────────────────────────────────────────────────────────
    // Magelight's GamepadConfig::bindings: one control code per action in Magelight's order (up, down, left, right,
    // accept, cancel, previousTab, nextTab, secondary, tertiary, toggleCursor), 0 keeping the default. A default counts
    // as taken: a control named for one action while it stays another's default is a control on two actions, which
    // Magelight refuses whole.
    inline constexpr std::size_t kGamepadSlots = 11;
    inline constexpr std::array<std::uint8_t, kGamepadSlots> kDefaultControls{1, 2, 3, 4, 11, 12, 9, 10, 13, 14, 8};
    inline constexpr std::array<std::string_view, kGamepadSlots> kGamepadActions{
        "Up", "Down", "Left", "Right", "Accept", "Cancel", "PreviousTab", "NextTab", "Secondary", "Tertiary", "ToggleCursor"};
    // Magelight's control names by code (the INI writes these); the sticks and triggers have no code and cannot be bound.
    inline constexpr std::array<std::string_view, 15> kControlNames{"", "DpadUp", "DpadDown", "DpadLeft", "DpadRight", "Start",
        "Back", "LeftThumb", "RightThumb", "LeftShoulder", "RightShoulder", "South", "East", "West", "North"};

    // The control code for a name the INI uses, any case; 0 for a name Magelight has no code for.
    [[nodiscard]] inline std::uint8_t ControlCode(std::string_view name)
    {
        const auto upper = [](char c) { return c >= 'a' && c <= 'z' ? static_cast<char>(c - 'a' + 'A') : c; };
        for (std::size_t code = 1; code < kControlNames.size(); ++code) {
            const auto control = kControlNames[code];
            if (name.size() != control.size()) continue;
            bool same = true;
            for (std::size_t i = 0; i < control.size() && same; ++i) same = upper(name[i]) == upper(control[i]);
            if (same) return static_cast<std::uint8_t>(code);
        }
        return 0;
    }

    struct GamepadBindings
    {
        std::array<std::uint8_t, kGamepadSlots> slots{};
        std::string problem;   // why a name was not taken, or why every default is kept; empty when all is well
    };

    // names: the INI's Accept, Cancel, Secondary, Tertiary, PreviousTab, NextTab and ToggleCursor, in that order. A name
    // Magelight does not know keeps its slot's default and is named in problem; a name that is its slot's default writes
    // 0. When the eleven slots' effective controls (named, else the default) are not all distinct, every slot is 0 and
    // problem says which control would be on two actions, since Magelight would refuse the whole config.
    [[nodiscard]] inline GamepadBindings MakeGamepadBindings(const std::array<std::string, 7>& names)
    {
        constexpr std::array<std::size_t, 7> kSlotOf{4, 5, 8, 9, 6, 7, 10};
        GamepadBindings result;
        const auto note = [&](std::string text) {
            if (!result.problem.empty()) result.problem += "; ";
            result.problem += text;
        };
        for (std::size_t i = 0; i < names.size(); ++i) {
            const auto slot = kSlotOf[i];
            if (names[i].empty()) continue;
            const auto code = ControlCode(names[i]);
            if (code == 0) {
                note(std::format("{}={} is not a control Magelight knows; its default is kept", kGamepadActions[slot], names[i]));
                continue;
            }
            result.slots[slot] = code == kDefaultControls[slot] ? 0 : code;
        }
        for (std::size_t a = 0; a < kGamepadSlots; ++a) {
            const auto control = result.slots[a] ? result.slots[a] : kDefaultControls[a];
            for (std::size_t b = a + 1; b < kGamepadSlots; ++b) {
                const auto other = result.slots[b] ? result.slots[b] : kDefaultControls[b];
                if (control != other) continue;
                note(std::format("{} would be on two actions ({}, {}); Magelight's defaults are kept", kControlNames[control],
                    kGamepadActions[a], kGamepadActions[b]));
                result.slots.fill(0);
                return result;
            }
        }
        return result;
    }
}

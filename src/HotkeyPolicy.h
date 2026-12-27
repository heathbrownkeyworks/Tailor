#pragma once

#include <cstdint>
#include <format>
#include <string>
#include <string_view>

// The rules for the chord that opens Tailor: which chords the page may set, and why one is refused.
// Engine-free: no RE, SKSE or precompiled-header includes, so tests and harnesses compile it bare.
namespace Tailor::Hotkey
{
    enum class Verdict { Apply, Same, NotAllowed, ClosesGame, UsedBy };

    struct Request
    {
        std::string modifier;
        int keyCode = 0;
    };

    struct Decision
    {
        Verdict verdict;
        std::uint32_t modifierScan = 0;
        std::uint32_t activateScan = 0;
        std::string key;
        std::string usedBy;
    };

    [[nodiscard]] inline std::uint32_t ModifierScan(std::string_view name)
    {
        if (name == "shift") return 0x2A;
        if (name == "alt") return 0x38;
        return 0;
    }

    [[nodiscard]] inline std::string_view ModifierName(std::uint32_t scan)
    {
        switch (scan) {
        case 0x2A:
        case 0x36: return "shift";
        case 0x1D:
        case 0x9D: return "ctrl";
        case 0x38:
        case 0xB8: return "alt";
        case 0: return "none";
        default: return "other";
        }
    }

    // Letters, digits and F1 to F12.
    [[nodiscard]] inline bool AllowedKey(int vk)
    {
        return (vk >= 'A' && vk <= 'Z') || (vk >= '0' && vk <= '9') || (vk >= 0x70 && vk <= 0x7B);
    }

    [[nodiscard]] inline std::string KeyName(int vk, std::uint32_t scan)
    {
        if (vk >= 0x70 && vk <= 0x7B) return "F" + std::to_string(vk - 0x6F);
        if ((vk >= 'A' && vk <= 'Z') || (vk >= '0' && vk <= '9')) return std::string(1, static_cast<char>(vk));
        return std::format("Key {}", scan);
    }

    [[nodiscard]] inline Decision Decide(const Request& request, std::uint32_t currentModifierScan,
        std::uint32_t currentActivateScan, std::uint32_t requestedScan, std::string_view usedBy)
    {
        if (request.modifier == "none" && request.keyCode == 0) {
            return Decision{
                currentActivateScan == 0 ? Verdict::Same : Verdict::Apply,
                0,
                0,
                "None",
                {}
            };
        }

        Decision decision{ Verdict::Apply, ModifierScan(request.modifier), requestedScan,
            KeyName(request.keyCode, requestedScan), {} };

        if (request.modifier != "shift" && request.modifier != "alt") {
            decision.verdict = Verdict::NotAllowed;
        } else if (!AllowedKey(request.keyCode) || requestedScan == 0) {
            decision.verdict = Verdict::NotAllowed;
        } else if (request.modifier == "alt" && request.keyCode == 0x73) {
            decision.verdict = Verdict::ClosesGame;
        } else if (!usedBy.empty()) {
            decision.verdict = Verdict::UsedBy;
            decision.usedBy = std::string(usedBy);
        } else if (decision.modifierScan == currentModifierScan && requestedScan == currentActivateScan) {
            decision.verdict = Verdict::Same;
        }
        return decision;
    }
}

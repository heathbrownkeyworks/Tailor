#pragma once

// What an outfit piece carried in the player's pack: its custom name, its tempering and its enchantment.
// Engine-free: only nlohmann and the standard library.

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

#include <nlohmann/json.hpp>

namespace Tailor::Outfits
{
    struct CraftedEffect
    {
        std::uint32_t formId = 0;   // the magic effect's local form ID, 1..0xFFFFFF
        std::string   plugin;
        float         magnitude = 0;
        std::uint32_t area = 0;
        std::uint32_t duration = 0;
        float         cost = 0;
    };

    struct CraftedPiece
    {
        std::string                name;       // empty: not renamed
        float                      health = 0; // 0: untempered
        std::vector<CraftedEffect> effects;
        std::uint16_t              charge = 0; // the enchantment's charge; the engine compares it when stacking

        bool Empty() const { return name.empty() && health == 0 && effects.empty(); }
    };

    inline nlohmann::json CraftedToJson(const CraftedPiece& piece)
    {
        nlohmann::json j = nlohmann::json::object();
        if (!piece.name.empty()) j["name"] = piece.name;
        if (piece.health != 0) j["health"] = piece.health;
        j["effects"] = nlohmann::json::array();
        for (const auto& e : piece.effects) {
            j["effects"].push_back({
                {"formId", e.formId},
                {"plugin", e.plugin},
                {"magnitude", e.magnitude},
                {"area", e.area},
                {"duration", e.duration},
                {"cost", e.cost}
            });
        }
        if (piece.charge != 0) j["charge"] = piece.charge;
        return j;
    }

    namespace detail
    {
        // An absent key reads as 0; a present one must be an unsigned integer that fits a uint32.
        inline std::uint32_t ReadU32(const nlohmann::json& j, const char* key)
        {
            const auto it = j.find(key);
            if (it == j.end()) return 0;
            if (!it->is_number_unsigned() || it->get<std::uint64_t>() > UINT32_MAX)
                throw std::runtime_error(std::string(key) + " is not a 32-bit unsigned integer");
            return it->get<std::uint32_t>();
        }
    }

    // Throws on a wrong type, an effect id outside 1..0xFFFFFF, or an empty effect plugin.
    inline CraftedPiece CraftedFromJson(const nlohmann::json& j)
    {
        if (!j.is_object()) throw std::runtime_error("crafted is not an object");
        CraftedPiece piece;
        piece.name = j.value("name", std::string{});
        piece.health = j.value("health", 0.0f);
        const auto charge = detail::ReadU32(j, "charge");
        if (charge > UINT16_MAX) throw std::runtime_error("charge is not a 16-bit unsigned integer");
        piece.charge = static_cast<std::uint16_t>(charge);
        if (j.contains("effects")) {
            if (!j["effects"].is_array()) throw std::runtime_error("effects is not a list");
            for (const auto& ej : j["effects"]) {
                if (!ej.is_object()) throw std::runtime_error("effect is not an object");
                CraftedEffect e;
                e.formId = detail::ReadU32(ej, "formId");
                e.plugin = ej.value("plugin", std::string{});
                e.magnitude = ej.value("magnitude", 0.0f);
                e.area = detail::ReadU32(ej, "area");
                e.duration = detail::ReadU32(ej, "duration");
                e.cost = ej.value("cost", 0.0f);
                if (e.formId < 1 || e.formId > 0xFFFFFF) throw std::runtime_error("effect id out of range");
                if (e.plugin.empty()) throw std::runtime_error("effect plugin is empty");
                piece.effects.push_back(std::move(e));
            }
        }
        return piece;
    }

    namespace detail
    {
        inline bool SameFloat(float a, float b) { return std::fabs(a - b) <= 0.001f; }

        inline char Lower(char c) { return (c >= 'A' && c <= 'Z') ? static_cast<char>(c + ('a' - 'A')) : c; }

        inline bool SameName(const std::string& a, const std::string& b)
        {
            return a.size() == b.size() &&
                   std::equal(a.begin(), a.end(), b.begin(), [](char x, char y) {
                       return Lower(x) == Lower(y);
                   });
        }
    }

    // Plugin names compare without case, floats within 0.001, effects in order; nullopt equals an empty piece.
    inline bool SameCrafted(const std::optional<CraftedPiece>& a, const std::optional<CraftedPiece>& b)
    {
        static const CraftedPiece kNone;
        const CraftedPiece& l = a ? *a : kNone;
        const CraftedPiece& r = b ? *b : kNone;
        if (l.name != r.name || !detail::SameFloat(l.health, r.health) || l.charge != r.charge ||
            l.effects.size() != r.effects.size())
            return false;
        for (std::size_t i = 0; i < l.effects.size(); ++i) {
            const auto& x = l.effects[i];
            const auto& y = r.effects[i];
            if (x.formId != y.formId || !detail::SameName(x.plugin, y.plugin) || x.area != y.area ||
                x.duration != y.duration || !detail::SameFloat(x.magnitude, y.magnitude) ||
                !detail::SameFloat(x.cost, y.cost))
                return false;
        }
        return true;
    }
}

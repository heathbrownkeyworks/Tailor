#pragma once

#include "outfit/ArmorItem.h"

#include <nlohmann/json.hpp>

// One outfit piece as outfits.json and the exports hold it. A plain piece has exactly formId, plugin and name;
// crafted is written only when the piece carries one.
inline nlohmann::json ItemToJson(const ArmorItem& item)
{
    nlohmann::json j = {
        {"formId", item.formId},
        {"plugin", item.plugin},
        {"name", item.name}
    };
    if (item.crafted && !item.crafted->Empty()) j["crafted"] = Tailor::Outfits::CraftedToJson(*item.crafted);
    return j;
}

inline ArmorItem ItemFromJson(const nlohmann::json& j)
{
    ArmorItem item;
    item.formId = j.value("formId", static_cast<RE::FormID>(0));
    item.plugin = j.value("plugin", std::string{});
    item.name = j.value("name", std::string{});
    if (j.contains("crafted") && !j["crafted"].is_null())
    {
        auto crafted = Tailor::Outfits::CraftedFromJson(j["crafted"]);
        if (!crafted.Empty()) item.crafted = std::move(crafted);
    }
    return item;
}

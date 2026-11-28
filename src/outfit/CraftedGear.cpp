#include "outfit/CraftedGear.h"
#include "outfit/Utf8.h"

#include <algorithm>
#include <cmath>
#include <cstring>

namespace Tailor::Outfits
{
    namespace
    {
        // The piece's effects as an enchantment carries them, for comparing what a list already has.
        std::vector<CraftedEffect> EffectsOf(const RE::EnchantmentItem* enchantment)
        {
            std::vector<CraftedEffect> effects;
            if (!enchantment) return effects;
            for (const auto* effect : enchantment->effects) {
                const auto* base = effect ? effect->baseEffect : nullptr;
                // A runtime base effect has no plugin to name it by.
                const auto* file = base && !base->IsDynamicForm() ? base->GetFile(0) : nullptr;
                if (!file) continue;
                const float magnitude = effect->effectItem.magnitude;
                if (!std::isfinite(magnitude) || !std::isfinite(effect->cost)) continue;
                effects.push_back({base->GetLocalFormID(), std::string(file->GetFilename()), magnitude,
                    effect->effectItem.area, effect->effectItem.duration, effect->cost});
            }
            return effects;
        }

        bool SameEffects(const RE::EnchantmentItem* enchantment, const CraftedPiece& piece)
        {
            CraftedPiece held;
            held.effects = EffectsOf(enchantment);
            CraftedPiece wanted;
            wanted.effects = piece.effects;
            return SameCrafted(held, wanted);
        }

        // CommonLibSSE-NG declares ExtraDataList() but defines no body (the layout depends on the runtime: AE 1.6.629+
        // puts a vtable before the data and the presence block), so `new RE::ExtraDataList()` cannot link. The list is
        // built by hand on the game's heap, as the spike measured on AE 1.6.1170: zeroed, a zeroed presence block, and
        // on AE 1.6.629+ the vtable copied from a list the engine made.
        struct ListLayout
        {
            std::size_t size;
            bool        vtable;
            std::size_t presenceOffset;
        };

        ListLayout Layout()
        {
            const bool newer = REL::Module::IsAE() &&
                               REL::Module::get().version().compare(SKSE::RUNTIME_SSE_1_6_629) != std::strong_ordering::less;
            return newer ? ListLayout{0x20, true, 0x10} : ListLayout{0x18, false, 0x08};
        }

        // The engine's ExtraDataList vtable: from a list in the player's inventory, else the player's own list.
        void* ListVtable()
        {
            static void* vtable = nullptr;
            if (vtable) return vtable;
            auto* player = RE::PlayerCharacter::GetSingleton();
            if (!player) return nullptr;
            RE::ExtraDataList* source = nullptr;
            auto* inventory = player->GetInventoryChanges();
            if (inventory && inventory->entryList) {
                for (auto* entry : *inventory->entryList) {
                    if (!entry || !entry->extraLists) continue;
                    for (auto* list : *entry->extraLists) {
                        if (list) {
                            source = list;
                            break;
                        }
                    }
                    if (source) break;
                }
            }
            if (!source) source = &player->extraList;
            std::memcpy(&vtable, source, sizeof(void*));
            return vtable;
        }

        RE::ExtraDataList* NewList()
        {
            static bool logged = false;
            const auto layout = Layout();
            void* vtable = layout.vtable ? ListVtable() : nullptr;
            if (layout.vtable && !vtable) {
                if (!logged) logger::warn("CraftedGear: no engine list to copy the ExtraDataList vtable from; crafted copies can't be made");
                logged = true;
                return nullptr;
            }
            auto* memory = static_cast<std::uint8_t*>(RE::malloc(layout.size));
            auto* presence = RE::malloc(0x18);
            if (!memory || !presence) {
                if (memory) RE::free(memory);
                if (presence) RE::free(presence);
                if (!logged) logger::warn("CraftedGear: the game's heap refused a new ExtraDataList");
                logged = true;
                return nullptr;
            }
            std::memset(memory, 0, layout.size);
            std::memset(presence, 0, 0x18);
            if (layout.vtable) std::memcpy(memory, &vtable, sizeof(void*));
            std::memcpy(memory + layout.presenceOffset, &presence, sizeof(void*));
            return reinterpret_cast<RE::ExtraDataList*>(memory);
        }

        std::string Number(float value)
        {
            const float rounded = std::round(value);
            return std::fabs(value - rounded) < 0.05f ? std::format("{}", static_cast<long long>(rounded)) : std::format("{:.1f}", value);
        }
    }

    std::optional<CraftedPiece> ReadCrafted(RE::ExtraDataList* extra)
    {
        if (!extra) return std::nullopt;
        CraftedPiece piece;
        if (const auto* enchantment = extra->GetByType<RE::ExtraEnchantment>(); enchantment && enchantment->enchantment) {
            piece.effects = EffectsOf(enchantment->enchantment);
            piece.charge = enchantment->charge;
        }
        if (const auto* text = extra->GetByType<RE::ExtraTextDisplayData>(); text && text->IsPlayerSet() && text->displayName.c_str()) {
            const std::string full = text->displayName.c_str();
            piece.name = SanitizeUtf8(full.substr(0, std::min<std::size_t>(full.size(), text->customNameLength)).c_str());
        }
        if (const auto* health = extra->GetByType<RE::ExtraHealth>();
            health && std::isfinite(health->health) && health->health != 1.0f) {
            piece.health = health->health;
        }
        if (piece.Empty()) return std::nullopt;
        return piece;
    }

    CraftedPiece Buildable(const CraftedPiece& piece)
    {
        auto built = piece;
        auto* dataHandler = RE::TESDataHandler::GetSingleton();
        std::erase_if(built.effects, [dataHandler](const CraftedEffect& e) {
            return !dataHandler || !dataHandler->LookupForm<RE::EffectSetting>(e.formId, e.plugin);
        });
        // No enchantment is made without an effect, so no charge either.
        if (built.effects.empty()) built.charge = 0;
        return built;
    }

    RE::EnchantmentItem* FindOrCreateEnchantment(const CraftedPiece& piece)
    {
        auto* dataHandler = RE::TESDataHandler::GetSingleton();
        auto* created = RE::BGSCreatedObjectManager::GetSingleton();
        if (!dataHandler || !created || piece.effects.empty()) return nullptr;

        RE::BSTArray<RE::Effect> effects;
        for (const auto& e : piece.effects) {
            auto* base = dataHandler->LookupForm<RE::EffectSetting>(e.formId, e.plugin);
            if (!base) {
                logger::warn("CraftedGear: effect {:06X} from '{}' isn't loaded; the piece is enchanted without it", e.formId, e.plugin);
                continue;
            }
            auto& effect = effects.emplace_back();
            effect.baseEffect = base;
            effect.effectItem.magnitude = e.magnitude;
            effect.effectItem.area = e.area;
            effect.effectItem.duration = e.duration;
            effect.cost = e.cost;
        }
        if (effects.empty()) return nullptr;
        // The engine returns the matching entry and counts one more user of it (measured on AE 1.6.1170).
        return created->AddArmorEnchantment(effects);
    }

    void ApplyCrafted(RE::ExtraDataList* extra, const CraftedPiece& piece)
    {
        if (!extra) return;
        if (!piece.effects.empty()) {
            // An NPC is dressed again and again: a list that already has this enchantment and charge keeps it, and
            // the engine's table is not asked again.
            const auto* held = extra->GetByType<RE::ExtraEnchantment>();
            if (!held || !held->enchantment || held->charge != piece.charge || !SameEffects(held->enchantment, piece)) {
                if (auto* enchantment = FindOrCreateEnchantment(piece)) extra->SetEnchantment(enchantment, piece.charge, false);
            }
        }
        if (!piece.name.empty()) extra->SetOverrideName(piece.name.c_str());
        if (piece.health != 0) {
            if (auto* health = extra->GetByType<RE::ExtraHealth>()) health->health = piece.health;
            else extra->Add(new RE::ExtraHealth(piece.health));
        }
    }

    RE::ExtraDataList* NewCraftedList(const CraftedPiece& piece)
    {
        auto* list = NewList();
        if (list) ApplyCrafted(list, piece);
        return list;
    }

    std::vector<std::string> EffectLines(const CraftedPiece& piece)
    {
        std::vector<std::string> lines;
        auto* dataHandler = RE::TESDataHandler::GetSingleton();
        if (!dataHandler) return lines;
        for (const auto& e : piece.effects) {
            const auto* base = dataHandler->LookupForm<RE::EffectSetting>(e.formId, e.plugin);
            const auto name = base ? SanitizeUtf8(base->GetFullName()) : std::string{};
            if (name.empty()) continue;
            lines.push_back(e.magnitude > 0 ? std::format("{} +{}", name, Number(e.magnitude)) : name);
        }
        return lines;
    }

    std::string QualityWord(float health)
    {
        if (!std::isfinite(health) || health <= 1.0f) return {};
        auto* settings = RE::GameSettingCollection::GetSingleton();
        if (!settings) return {};
        // The highest level whose threshold the tempering reaches, as the game names it.
        for (int level = 6; level >= 1; --level) {
            auto* threshold = settings->GetSetting(std::format("fHealthDataValue{}", level).c_str());
            if (!threshold || health + 0.0001f < threshold->GetFloat()) continue;
            auto* word = settings->GetSetting(std::format("sHealthDataPrefixArmo{}", level).c_str());
            return word ? SanitizeUtf8(word->GetString()) : std::string{};
        }
        return {};
    }
}

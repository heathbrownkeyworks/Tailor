#include "player/PlayerPack.h"
#include "events/SituationHelmets.h"
#include "outfit/CraftedGear.h"
#include "player/PlayerWardrobe.h"
#include "wig/WigLibrary.h"

#include <algorithm>
#include <unordered_set>

namespace Tailor::Player
{
    namespace
    {
        // One copy, or one stack of identical copies, that may be taken. A plain copy has no list.
        struct Listed
        {
            RE::TESObjectARMO* armor = nullptr;
            RE::ExtraDataList* extra = nullptr;
            std::int32_t count = 0;
            std::optional<Tailor::Outfits::CraftedPiece> crafted;
        };

        bool Contains(const std::vector<CopyKey>& keys, const CopyKey& key)
        {
            return std::ranges::find(keys, key) != keys.end();
        }

        std::optional<CopyKey> KeyOf(RE::TESObjectARMO* armor, RE::ExtraDataList* extra)
        {
            auto* id = extra ? extra->GetByType<RE::ExtraUniqueID>() : nullptr;
            if (!id) return std::nullopt;
            return CopyKey{armor->GetFormID(), id->baseID, id->uniqueID};
        }

        RE::InventoryEntryData* EntryOf(RE::Actor* player, RE::TESBoundObject* object)
        {
            auto* inventory = player->GetInventoryChanges();
            if (!inventory || !inventory->entryList) return nullptr;
            for (auto* entry : *inventory->entryList) {
                if (entry && entry->object == object) return entry;
            }
            return nullptr;
        }

        RE::ExtraDataList* Find(RE::Actor* player, RE::TESObjectARMO* armor, const CopyKey& key)
        {
            auto* entry = EntryOf(player, armor);
            if (!entry || !entry->extraLists) return nullptr;
            for (auto* extra : *entry->extraLists) {
                if (const auto found = KeyOf(armor, extra); found && *found == key) return extra;
            }
            return nullptr;
        }

        std::int32_t Count(RE::Actor* player, RE::TESObjectARMO* armor)
        {
            const auto counts = player->GetInventoryCounts();
            const auto it = counts.find(armor);
            return it == counts.end() ? 0 : it->second;
        }

        // Tailor's tag, as the wardrobe gives one, so the copy is found again as itself.
        CopyKey Tag(RE::Actor* player, RE::TESObjectARMO* armor, RE::ExtraDataList* list)
        {
            auto* id = new RE::ExtraUniqueID(player->GetFormID(), player->GetInventoryChanges()->GetNextUniqueID());
            list->Add(id);
            player->AddChange(RE::TESObjectREFR::ChangeFlags::kInventory);
            return {armor->GetFormID(), id->baseID, id->uniqueID};
        }

        std::optional<ArmorItem> ItemOf(RE::TESObjectARMO* armor, const std::optional<Tailor::Outfits::CraftedPiece>& crafted)
        {
            // A form made at run time has no plugin, and an outfit never names one.
            const auto* file = armor->GetFile(0);
            if (!file) return std::nullopt;
            ArmorItem item{armor->GetLocalFormID(), std::string(file->GetFilename()), SanitizeUtf8(armor->GetName())};
            if (crafted && !crafted->name.empty()) item.name = crafted->name;
            item.crafted = crafted;
            return item;
        }

        // Every copy the pack lists (see PlayerPack::List).
        std::vector<Listed> Listing(RE::Actor* player)
        {
            std::vector<Listed> result;
            auto& wardrobe = PlayerWardrobe::GetSingleton();
            const auto state = wardrobe.State();
            const bool previewing = wardrobe.IsPreviewing();
            const auto wornAtStart = wardrobe.PreviewWornAtStart();
            std::unordered_set<RE::TESObjectARMO*> wigs;
            for (auto* wig : WigLibrary::GetSingleton().ResolvedWigs()) wigs.insert(wig);

            for (const auto& [object, total] : player->GetInventoryCounts()) {
                auto* armor = object ? object->As<RE::TESObjectARMO>() : nullptr;
                if (!armor || total <= 0 || wigs.contains(armor) || !armor->GetFile(0)) continue;
                if ((armor->formFlags & RE::TESObjectARMO::RecordFlags::kNonPlayable) != 0) continue;
                const char* name = armor->GetName();
                if (!name || !*name) continue;
                auto* entry = EntryOf(player, armor);
                if (entry && entry->IsQuestObject()) continue;
                std::int32_t inLists = 0;
                if (entry && entry->extraLists) {
                    for (auto* extra : *entry->extraLists) {
                        if (!extra) continue;
                        const auto count = extra->GetCount();
                        inLists += count;
                        const auto key = KeyOf(armor, extra);
                        if (key && (Contains(state.tailorCopies, *key) || Contains(state.wigCopies, *key))) continue;
                        const bool worn = previewing ? key && Contains(wornAtStart, *key) : extra->GetWorn();
                        if (worn || count <= 0) continue;
                        result.push_back({armor, extra, count, Tailor::Outfits::ReadCrafted(extra)});
                    }
                }
                // Plain copies carry no list: the engine only counts them.
                if (const auto plain = total - inLists; plain > 0) result.push_back({armor, nullptr, plain, std::nullopt});
            }
            return result;
        }

        // A copy with extra data as it was before a removal meant for a plain copy, enough to give it back as itself.
        struct ListSnapshot
        {
            RE::ExtraDataList* extra = nullptr;
            std::int32_t count = 0;
            bool worn = false;
            std::optional<Tailor::Outfits::CraftedPiece> crafted;
            std::optional<CopyKey> key;
            RE::TESForm* owner = nullptr;
        };

        std::vector<ListSnapshot> SnapshotLists(RE::Actor* player, RE::TESObjectARMO* armor)
        {
            std::vector<ListSnapshot> lists;
            auto* entry = EntryOf(player, armor);
            if (!entry || !entry->extraLists) return lists;
            for (auto* extra : *entry->extraLists) {
                if (!extra) continue;
                lists.push_back({extra, extra->GetCount(), extra->GetWorn(), Tailor::Outfits::ReadCrafted(extra), KeyOf(armor, extra),
                    extra->GetOwner()});
            }
            return lists;
        }

        std::vector<ListedCount> CountLists(RE::Actor* player, RE::TESObjectARMO* armor)
        {
            std::vector<ListedCount> counts;
            auto* entry = EntryOf(player, armor);
            if (!entry || !entry->extraLists) return counts;
            for (auto* extra : *entry->extraLists) {
                if (extra) counts.push_back({reinterpret_cast<std::uintptr_t>(extra), extra->GetCount()});
            }
            return counts;
        }

        // The engine took this copy instead of a plain one: one of it goes back, carrying its own unique ID again so
        // every record that names it still finds it, its owner and crafted data, and worn again when it was.
        void RestoreListed(RE::Actor* player, RE::TESObjectARMO* armor, const ListSnapshot& gone)
        {
            std::optional<Tailor::Outfits::CraftedPiece> built;
            if (gone.crafted) {
                built = Tailor::Outfits::Buildable(*gone.crafted);
                if (built->Empty()) built.reset();
            }
            RE::ExtraDataList* list = nullptr;
            if (built || gone.key || gone.worn || gone.owner) {
                list = Tailor::Outfits::NewCraftedList(built ? *built : Tailor::Outfits::CraftedPiece{});
                if (!list) logger::warn("Pack: no list could be made to give back {:08X}; it goes back plain", armor->GetFormID());
            }
            std::optional<CopyKey> key;
            if (list) {
                if (gone.key) {
                    list->Add(new RE::ExtraUniqueID(gone.key->owner, gone.key->unique));
                    player->AddChange(RE::TESObjectREFR::ChangeFlags::kInventory);
                    key = gone.key;
                } else if (gone.worn) {
                    key = Tag(player, armor, list);
                }
                if (gone.owner) list->SetOwner(gone.owner);
            }
            player->AddObjectToContainer(armor, list, 1, nullptr);
            if (gone.worn && key) {
                if (auto* back = Find(player, armor, *key))
                    RE::ActorEquipManager::GetSingleton()->EquipObject(player, armor, back, 1, nullptr, false, false, false, true);
            }
        }

        // Back into every record the copy came from: the wardrobe's, Hide Helmets' ledger, or both.
        void Enter(RE::Actor* player, PackOrigin origin, bool helmets, const CopyKey& key)
        {
            if (origin == PackOrigin::Helmets || helmets)
                SituationHelmets::GetSingleton().EnterCopy(player->GetFormID(), {key.form, key.owner, key.unique});
            if (origin == PackOrigin::OwnGear || origin == PackOrigin::OwnGearNote)
                PlayerWardrobe::GetSingleton().EnterCopy(origin, key);
        }
    }

    PlayerPack& PlayerPack::GetSingleton()
    {
        static PlayerPack singleton;
        return singleton;
    }

    std::vector<PackRow> PlayerPack::List() const
    {
        auto* player = RE::PlayerCharacter::GetSingleton();
        if (!player) return {};
        std::vector<ArmorItem> copies;
        for (const auto& copy : Listing(player)) {
            const auto item = ItemOf(copy.armor, copy.crafted);
            if (!item) continue;
            for (std::int32_t i = 0; i < copy.count; ++i) copies.push_back(*item);
        }
        return GroupRows(copies);
    }

    PlayerPack::TakeResult PlayerPack::Take(const ArmorItem& piece)
    {
        auto* player = RE::PlayerCharacter::GetSingleton();
        auto* armor = piece.Resolve();
        if (!player || !armor) return TakeResult::Gone;
        // A copy off first, so the preview need not change; a plain copy before a list, since it is the stack's.
        const auto cost = [](const Listed& copy) { return (copy.extra && copy.extra->GetWorn() ? 2 : 0) + (copy.extra ? 1 : 0); };
        std::optional<Listed> chosen;
        for (const auto& copy : Listing(player)) {
            if (copy.armor != armor || !Tailor::Outfits::SameCrafted(copy.crafted, piece.crafted)) continue;
            if (!chosen || cost(copy) < cost(*chosen)) chosen = copy;
        }
        if (!chosen) {
            logger::info("Pack: no copy of {:08X} carrying that piece is left to take", armor->GetFormID());
            return TakeResult::Gone;
        }
        const auto item = ItemOf(armor, chosen->crafted);
        if (!item) return TakeResult::Gone;

        auto* extra = chosen->extra;
        auto key = KeyOf(armor, extra);
        if (extra && extra->GetWorn()) {
            // The preview has it on. Tagged first, so it is found again after the unequip, which may rebuild lists.
            if (!key) key = Tag(player, armor, extra);
            RE::ActorEquipManager::GetSingleton()->UnequipObject(player, armor, extra, 1, nullptr, false, false, false, true);
            extra = Find(player, armor, *key);
            if (!extra || extra->GetWorn()) {
                logger::warn("Pack: the preview's copy of {:08X} would not come off; nothing was taken", armor->GetFormID());
                return TakeResult::Gone;
            }
        }
        // A tag on a single copy may be in a record; a stack's is not one copy's.
        // A helmet Hide Helmets took off may sit in the own-gear note and in its ledger at once: both forget it.
        PackOrigin origin = PackOrigin::Pack;
        bool helmets = false;
        const bool single = key && extra->GetCount() == 1;
        if (single) {
            origin = PlayerWardrobe::GetSingleton().ForgetCopy(*key);
            helmets = SituationHelmets::GetSingleton().ForgetCopy(player->GetFormID(), {key->form, key->owner, key->unique});
            if (origin == PackOrigin::Pack && helmets) origin = PackOrigin::Helmets;
        }
        const auto before = Count(player, armor);
        // Without a list the engine chooses the copy: every copy with one is noted first, to see which left.
        const auto lists = extra ? std::vector<ListSnapshot>{} : SnapshotLists(player, armor);
        player->RemoveItem(armor, 1, RE::ITEM_REMOVE_REASON::kRemove, extra, nullptr);
        if (!extra && Count(player, armor) == before - 1) {
            std::vector<ListedCount> counted;
            for (const auto& list : lists) counted.push_back({reinterpret_cast<std::uintptr_t>(list.extra), list.count});
            if (const auto taken = ListedCopyTaken(counted, CountLists(player, armor))) {
                // Not the plain copy: that one goes back as it was, nothing is held, and the click is refused.
                logger::warn("Pack: removing a plain {:08X} took a copy with extra data instead; it went back and nothing was taken",
                    armor->GetFormID());
                RestoreListed(player, armor, lists[*taken]);
                return TakeResult::Gone;
            }
        }
        if (Count(player, armor) != before - 1) {
            // Nothing left the inventory: nothing is held, and the copy keeps its record.
            logger::error("Pack: {:08X} did not leave the inventory ({} before, {} after); nothing was taken",
                armor->GetFormID(), before, Count(player, armor));
            if (single) Enter(player, origin, helmets, *key);
            return TakeResult::Gone;
        }
        {
            std::scoped_lock lock(_mutex);
            _pending.Add({*item, origin, helmets});
        }
        logger::info("Pack: took {:08X} '{}'{} (origin {}{})", armor->GetFormID(), item->name, item->crafted ? " with crafted data" : "",
            static_cast<int>(origin), helmets ? ", also in Hide Helmets' ledger" : "");
        return TakeResult::Taken;
    }

    bool PlayerPack::GiveBack(const PendingPiece& piece)
    {
        auto* player = RE::PlayerCharacter::GetSingleton();
        auto* armor = piece.item.Resolve();
        if (!player || !armor) {
            logger::warn("Pack: {} {:08X} '{}' is not loaded and could not be given back", piece.item.plugin, piece.item.formId, piece.item.name);
            return false;
        }
        // What this game can build of the piece; effects whose plugin isn't loaded are lost with it.
        std::optional<Tailor::Outfits::CraftedPiece> wanted;
        if (piece.item.crafted && !piece.item.crafted->Empty()) {
            wanted = Tailor::Outfits::Buildable(*piece.item.crafted);
            if (wanted->Empty()) {
                logger::warn("Pack: none of {:08X}'s crafted data can be built in this game; it goes back plain", armor->GetFormID());
                wanted.reset();
            }
        }
        // Back in the pack it goes untagged, so it can stack with copies like it. A copy from a record is tagged
        // before the add, as the wardrobe's are, so it is found again and rejoins the record.
        const bool record = piece.origin != PackOrigin::Pack || piece.helmets;
        RE::ExtraDataList* list = nullptr;
        if (wanted || record) {
            list = Tailor::Outfits::NewCraftedList(wanted ? *wanted : Tailor::Outfits::CraftedPiece{});
            if (!list) {
                logger::warn("Pack: no list could be made for {:08X}; it goes back plain{}", armor->GetFormID(),
                    record ? " and leaves its record" : "");
            }
        }
        std::optional<CopyKey> key;
        if (list && record) key = Tag(player, armor, list);
        player->AddObjectToContainer(armor, list, 1, nullptr);
        if (key) {
            if (Find(player, armor, *key)) {
                Enter(player, piece.origin, piece.helmets, *key);
            } else {
                logger::warn("Pack: {:08X} is back, but not as the copy Tailor tagged; it leaves its record", armor->GetFormID());
            }
        }
        logger::info("Pack: gave back {:08X} '{}'", armor->GetFormID(), piece.item.name);
        return true;
    }

    bool PlayerPack::PutBack(const ArmorItem& piece)
    {
        std::optional<PendingPiece> held;
        {
            std::scoped_lock lock(_mutex);
            held = _pending.Remove(piece);
        }
        return held && GiveBack(*held);
    }

    int PlayerPack::PutBackAll()
    {
        std::vector<PendingPiece> all;
        {
            std::scoped_lock lock(_mutex);
            all = _pending.TakeAll();
        }
        int given = 0;
        for (const auto& piece : all) {
            if (GiveBack(piece)) ++given;
        }
        return given;
    }

    void PlayerPack::Commit(const std::vector<ArmorItem>& saved)
    {
        std::vector<PendingPiece> left;
        {
            std::scoped_lock lock(_mutex);
            left = _pending.Commit(saved);
        }
        for (const auto& piece : left) GiveBack(piece);
        if (!left.empty()) logger::info("Pack: the saved outfit left out {} piece(s); they went back", left.size());
    }

    bool PlayerPack::MayStore(const ArmorItem& piece, const std::vector<ArmorItem>& existing) const
    {
        std::scoped_lock lock(_mutex);
        return MayStoreCrafted(piece, _pending, existing);
    }

    std::string PlayerPack::Save() const
    {
        std::scoped_lock lock(_mutex);
        if (_pending.Size() == 0) return {};
        return _pending.ToJson().dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
    }

    void PlayerPack::Load(std::string_view payload)
    {
        PendingPieces loaded;
        try {
            loaded = PendingPieces::FromJson(nlohmann::json::parse(payload));
        } catch (const std::exception& e) {
            logger::error("Co-save: unreadable pack record, nothing to give back: {}", e.what());
        }
        if (loaded.Size()) logger::info("Co-save: {} piece(s) were held from the pack when this game was saved", loaded.Size());
        std::scoped_lock lock(_mutex);
        _loaded = std::move(loaded);
    }

    void PlayerPack::GiveBackLoaded()
    {
        std::vector<PendingPiece> all;
        {
            std::scoped_lock lock(_mutex);
            all = _loaded.TakeAll();
        }
        int given = 0;
        for (const auto& piece : all) {
            if (GiveBack(piece)) ++given;
        }
        if (!all.empty()) logger::info("Pack: gave back {} of {} piece(s) held when this game was saved", given, all.size());
    }

    void PlayerPack::Clear()
    {
        std::scoped_lock lock(_mutex);
        _pending.TakeAll();
        _loaded.TakeAll();
    }
}

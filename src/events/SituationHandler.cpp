#include "events/SituationHandler.h"
#include "DelayedTask.h"
#include "api/ModApi.h"
#include "api/ModApiPolicy.h"
#include "api/ModOverrides.h"
#include "api/SituationRules.h"
#include "compat/OBodyCompat.h"
#include "compat/SceneCompat.h"
#include "events/DressAuditPolicy.h"
#include "events/HideSettingsPolicy.h"
#include "events/LocationSituationPolicy.h"
#include "events/RandomOutfitPolicy.h"
#include "events/SituationHelmets.h"
#include "events/SituationWeapons.h"
#include "events/SituationWeaponsPolicy.h"
#include "events/SleepStatePolicy.h"
#include "events/WarmPolicy.h"
#include "events/WarmWeather.h"
#include "wig/WigSituationPolicy.h"
#include "outfit/Children.h"
#include "outfit/OutfitLibrary.h"
#include "outfit/OutfitManager.h"
#include "outfit/OutfitStore.h"
#include "player/PlayerIds.h"
#include "player/PlayerTarget.h"
#include "player/PlayerWardrobe.h"
#include "PreferenceStore.h"
#include "wig/WigAssignments.h"
#include "wig/WigManager.h"
#include "ui/TailorUI.h"
#include <algorithm>
#include <cmath>
#include <exception>
#include <functional>
#include <memory>
#include <thread>
#include <chrono>
#include <utility>

namespace
{
    std::atomic<std::uint64_t> sSituationGeneration{1};

    bool IsSleepSituation(RE::Actor* actor)
    {
        if (Tailor::Situations::IsSleepState(Tailor::Situations::ReadSleepState(actor))) return true;

        // Preserve furniture-based support for beds with unusual state/idle
        // behavior. Native sleep intent does not require an occupied bed yet.
        if (const auto handle = actor->GetOccupiedFurniture(); handle) {
            if (auto ref = handle.get()) {
                if (auto* base = ref->GetBaseObject()) {
                    if (auto* furniture = base->As<RE::TESFurniture>()) {
                        return furniture->furnFlags.all(RE::TESFurniture::ActiveMarker::kCanSleep);
                    }
                }
            }
        }
        return false;
    }

    // The saved outfits this NPC can wear: they exist and fit the NPC's sex.
    OutfitLibrary::Wearable WearableBy(RE::FormID actorId)
    {
        return OutfitManager::WearableBy(RE::TESForm::LookupByID<RE::Actor>(actorId));
    }

    void ClearRestoreDefaultPendingIfSet(RE::FormID actorId)
    {
        auto& assignments = OutfitAssignments::GetSingleton();
        if (assignments.IsRestoreDefaultPending(actorId)) {
            assignments.ClearRestoreDefaultPending(actorId);
            assignments.Save();
        }
    }

    void QueueGameTask(std::function<void()> task)
    {
        auto* taskInterface = SKSE::GetTaskInterface();
        if (!taskInterface || !task) return;
        try {
            taskInterface->AddTask([fn = std::move(task)]() {
                try {
                    fn();
                } catch (const std::exception& e) {
                    logger::error("SituationHandler: uncaught exception in queued task: {}", e.what());
                } catch (...) {
                    logger::error("SituationHandler: unknown exception in queued task");
                }
            });
        } catch (const std::exception& e) {
            logger::error("SituationHandler: failed to queue task: {}", e.what());
        } catch (...) {
            logger::error("SituationHandler: unknown error queueing task");
        }
    }
}

SituationHandler* SituationHandler::GetSingleton()
{
    static SituationHandler singleton;
    return &singleton;
}

bool SituationHandler::IsUnsafeRestoreMenuOpen()
{
    auto* ui = RE::UI::GetSingleton();
    return ui && (
        ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
        ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
        ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME));
}

void SituationHandler::Register()
{
    auto* events = RE::ScriptEventSourceHolder::GetSingleton();
    if (events) {
        events->AddEventSink<RE::TESActorLocationChangeEvent>(GetSingleton());
        events->AddEventSink<RE::TESFurnitureEvent>(GetSingleton());
        events->AddEventSink<RE::TESSleepStopEvent>(GetSingleton());
        logger::info("SituationHandler registered for location change, furniture and sleep-stop events");
    }

    auto* ui = RE::UI::GetSingleton();
    if (ui) {
        ui->AddEventSink<RE::MenuOpenCloseEvent>(GetSingleton());
        logger::info("SituationHandler registered for menu open/close events (wait/sleep re-eval)");
    }
}

void SituationHandler::Initialize()
{
    _kwPlayerHouse = RE::TESForm::LookupByID<RE::BGSKeyword>(0x000FC1A3);  // LocTypePlayerHouse
    _kwHouse       = RE::TESForm::LookupByID<RE::BGSKeyword>(0x0001CB85);  // LocTypeHouse
    _kwCity        = RE::TESForm::LookupByID<RE::BGSKeyword>(0x00013168);  // LocTypeCity
    _kwTown        = RE::TESForm::LookupByID<RE::BGSKeyword>(0x00013166);  // LocTypeTown
    _kwSettlement  = RE::TESForm::LookupByID<RE::BGSKeyword>(0x00013167);  // LocTypeSettlement
    _kwDwelling    = RE::TESForm::LookupByID<RE::BGSKeyword>(0x000130DC);  // LocTypeDwelling
    _kwInn         = RE::TESForm::LookupByID<RE::BGSKeyword>(0x0001CB87);  // LocTypeInn

    logger::info("SituationHandler: keywords initialized (PlayerHouse={}, House={}, City={}, Town={}, Settlement={}, Dwelling={}, Inn={})",
        _kwPlayerHouse != nullptr, _kwHouse != nullptr, _kwCity != nullptr, _kwTown != nullptr,
        _kwSettlement != nullptr, _kwDwelling != nullptr, _kwInn != nullptr);
}

OutfitSituation SituationHandler::EvaluateSituation(RE::Actor* actor, bool includeSwimming, bool quiet) const
{
    if (!actor) return OutfitSituation::Adventuring;
    if (includeSwimming && Tailor::Situations::IsInWater(
            actor->GetWaterHeight(), actor->GetPosition().z, actor->AsActorState()->IsSwimming())) {
        return OutfitSituation::Swimming;
    }

    // Priority 1: sleep intent, entry, sleep and waking; no idle names required.
    if (IsSleepSituation(actor)) {
        if (!quiet) {
            logger::info("EvaluateSituation: {} sleepState={} → Sleep",
                actor->GetDisplayFullName(), static_cast<int>(Tailor::Situations::ReadSleepState(actor)));
        }
        return OutfitSituation::Sleep;
    }

    // Priority 1b: Warm, outdoors in cold weather or a snowy region.
    if (Tailor::Situations::IsColdOutdoors(actor)) {
        if (!quiet) logger::info("EvaluateSituation: {} outdoors in the cold → Warm", actor->GetDisplayFullName());
        return OutfitSituation::Warm;
    }

    return EvaluateLocationSituation(actor, quiet);
}

OutfitSituation SituationHandler::EvaluateLocationSituation(RE::Actor* actor, bool quiet) const
{
    if (!actor) return OutfitSituation::Adventuring;
    auto* location = actor->GetCurrentLocation();
    const auto has = [location](RE::BGSKeyword* keyword) { return keyword && location && location->HasKeyword(keyword); };
    // Home is the player's house; NPCs are Home in any house (LocTypeHouse). LocTypeDwelling, on nearly every
    // inhabited interior (inns, shops, temples, castles), stays Town.
    const auto situation = Tailor::Situations::LocationSituation<OutfitSituation>(location != nullptr, actor->IsPlayerRef(),
        has(_kwPlayerHouse), has(_kwHouse),
        has(_kwCity) || has(_kwTown) || has(_kwSettlement) || has(_kwDwelling) || has(_kwInn));
    if (!quiet) {
        if (!location) {
            logger::info("EvaluateSituation: {} has no location → Adventuring", actor->GetDisplayFullName());
        } else {
            logger::info("EvaluateSituation: {} at '{}' → {}", actor->GetDisplayFullName(), location->GetFullName(),
                situation == OutfitSituation::Home ? "Home" : situation == OutfitSituation::Town ? "Town" : "Adventuring (no keyword match)");
        }
    }
    return situation;
}

bool SituationHandler::IsSleeping(RE::Actor* actor) const
{
    return IsSleepSituation(actor);
}

// --- Randomized outfit helpers ---

float SituationHandler::GetGameDaysPassed()
{
    auto* global = RE::TESForm::LookupByID<RE::TESGlobal>(0x39);  // GameDaysPassed
    return global ? global->value : 0.0f;
}

int SituationHandler::ResolveRandomOutfit(RE::FormID actorId, OutfitSituation situation)
{
    return PickDaily(_randomStates, actorId, situation, RandomPool(actorId, situation));
}

int SituationHandler::PickDaily(std::unordered_map<RE::FormID, ActorRandomState>& states, RE::FormID actorId,
    OutfitSituation situation, const std::vector<int>& pool)
{
    int sitIdx = static_cast<int>(situation);
    if (sitIdx < 1 || sitIdx > kLastOutfitSituation) return 0;

    auto& rs = states[actorId].slots[sitIdx - 1];
    if (pool.empty()) {
        rs.lastRandomOutfitId = 0;
        return 0;
    }
    float currentDay = GetGameDaysPassed();

    if (!Tailor::Situations::IsRandomOutfitCurrent(rs.lastRandomOutfitId, rs.lastRandomDay, currentDay, pool)) {
        int previous = rs.lastRandomOutfitId;
        int poolSize = static_cast<int>(pool.size());
        std::uniform_int_distribution<int> dist(0, poolSize - 1);
        int picked = pool[dist(_rng)];

        // Avoid repeating the previous outfit when the pool has more than one option.
        // Without this the visual change is invisible to the user when the RNG repeats.
        if (poolSize > 1 && picked == previous) {
            int tries = 0;
            while (picked == previous && tries < 8) {
                picked = pool[dist(_rng)];
                ++tries;
            }
        }

        rs.lastRandomOutfitId = picked;
        rs.lastRandomDay = currentDay;
        logger::info("ResolveRandomOutfit: actor 0x{:X} sit={} rolled outfit {} (day={:.0f}, pool={}, prev={})",
            actorId, sitIdx, rs.lastRandomOutfitId, std::floor(currentDay), poolSize, previous);
    }

    return rs.lastRandomOutfitId;
}

// What a random slot rolls from: the situation's category, only outfits the actor can wear,
// and for Adventuring its armor type. The player's kept pick is checked against it too.
std::vector<int> SituationHandler::RandomPool(RE::FormID actorId, OutfitSituation situation) const
{
    static const char* sitTypeMap[] = { "", "adventuring", "town", "home", "sleep", "swimming", "warm" };
    const int sitIdx = static_cast<int>(situation);
    if (sitIdx < 1 || sitIdx > kLastOutfitSituation) return {};

    auto& library = OutfitLibrary::GetSingleton();
    const auto type = situation == OutfitSituation::Adventuring
        ? OutfitAssignments::GetSingleton().GetAdventuringArmorType(actorId) : OutfitArmorType::Any;
    return library.FilterAdventuringEligible(library.GetSituationOutfitIds(sitTypeMap[sitIdx]), type, WearableBy(actorId));
}

// --- Situation category rules (mod API 1.1) ---

bool SituationHandler::RuleDressed(RE::FormID actorId) const
{
    return SituationRules::GetSingleton().HasActorRules(actorId) || _factionMatched.contains(actorId);
}

void SituationHandler::RequestFactionScan()
{
    _factionScanRequested.store(true);
}

bool SituationHandler::InRuledFaction(RE::Actor* actor) const
{
    if (!actor) return false;
    // Copied first: the store's lock is never held while the engine is asked.
    for (const auto& rule : SituationRules::GetSingleton().FactionRules()) {
        const auto* faction = RE::TESForm::LookupByID<RE::TESFaction>(rule.faction);
        if (faction && actor->IsInFaction(faction)) return true;
    }
    return false;
}

bool SituationHandler::RecordDressedByAnother(RE::Actor* actor) const
{
    const auto* base = actor ? actor->GetActorBase() : nullptr;
    if (!base) return false;
    const auto sameRecord = [actor, base](const RE::Actor* other) {
        return other && other != actor && other->GetActorBase() == base;
    };
    if (std::ranges::any_of(_factionMatched, [&](RE::FormID id) { return sameRecord(RE::TESForm::LookupByID<RE::Actor>(id)); })) {
        return true;
    }
    auto* processLists = RE::ProcessLists::GetSingleton();
    if (!processLists) return false;
    for (const auto& handle : processLists->highActorHandles) {
        const auto ptr = handle.get();
        const auto* other = ptr.get();
        if (!sameRecord(other)) continue;
        const auto id = other->GetFormID();
        if (OutfitAssignments::GetSingleton().HasAssignment(id) || ModOverrides::GetSingleton().Contains(id) ||
            SituationRules::GetSingleton().HasActorRules(id)) {
            return true;
        }
    }
    return false;
}

// A rule's category, for this NPC: the outfits in it they can wear. The mod chose the category on purpose, so the
// Adventuring armor type doesn't narrow it.
std::vector<int> SituationHandler::RulePool(RE::FormID actorId, int categoryId) const
{
    std::vector<int> pool;
    if (categoryId <= 0) return pool;
    if (const auto* category = OutfitLibrary::GetSingleton().GetCategoryById(categoryId)) pool = category->outfitIds;
    const auto wearable = WearableBy(actorId);
    std::erase_if(pool, [&wearable](int outfitId) { return !wearable(outfitId); });
    return pool;
}

int SituationHandler::RulePick(RE::FormID actorId, OutfitSituation situation, int categoryId)
{
    const auto pool = RulePool(actorId, categoryId);
    // A category with nothing they can wear leaves the link unanswered, and the day's pick as it was.
    if (pool.empty()) return 0;
    // The rules' own daily state: the person's own Random never resets it.
    return PickDaily(_rulePickStates, actorId, situation, pool);
}

int SituationHandler::ActorRulePick(RE::FormID actorId, OutfitSituation situation)
{
    const int categoryId = SituationRules::GetSingleton().ActorCategory(actorId, static_cast<int>(situation));
    return categoryId > 0 ? RulePick(actorId, situation, categoryId) : 0;
}

std::vector<Tailor::Api::FactionRuleEntry> SituationHandler::MatchingFactionRules(RE::FormID actorId, OutfitSituation situation) const
{
    std::vector<Tailor::Api::FactionRuleEntry> matching;
    // Only someone the scan matched: it leaves out the player, children, the dead and actors sharing a dressed record.
    if (!_factionMatched.contains(actorId)) return matching;
    auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
    if (!actor) return matching;
    // Copied first: the store's lock is never held while the engine is asked.
    for (const auto& rule : SituationRules::GetSingleton().FactionRules()) {
        if (rule.situation != static_cast<int>(situation)) continue;
        const auto* faction = RE::TESForm::LookupByID<RE::TESFaction>(rule.faction);
        if (faction && actor->IsInFaction(faction)) matching.push_back(rule);
    }
    return matching;
}

int SituationHandler::FactionRulePick(RE::FormID actorId, OutfitSituation situation)
{
    return Tailor::Api::NewestFactionPick(MatchingFactionRules(actorId, situation), [&](int categoryId) {
        return RulePick(actorId, situation, categoryId);
    });
}

// Whether a mod's rule would answer this situation's own link, without picking: a per-NPC rule or a matching faction
// rule whose category holds an outfit they can wear.
bool SituationHandler::HasRuleChoice(RE::FormID actorId, OutfitSituation situation) const
{
    const int categoryId = SituationRules::GetSingleton().ActorCategory(actorId, static_cast<int>(situation));
    if (categoryId > 0 && !RulePool(actorId, categoryId).empty()) return true;
    return std::ranges::any_of(MatchingFactionRules(actorId, situation), [&](const Tailor::Api::FactionRuleEntry& rule) {
        return !RulePool(actorId, rule.category).empty();
    });
}

int SituationHandler::ResolveOutfitForSituation(RE::FormID actorId, OutfitSituation situation)
{
    // A mod's override answers for every situation but water, which leaves it on; managed or not. One the actor no
    // longer fits (its sex was changed) is skipped, never removed, as assigned outfits are, until it fits again.
    if (const auto forced = ModOverrides::GetSingleton().Get(actorId); forced && WearableBy(actorId)(*forced)) {
        return situation == OutfitSituation::Swimming ? 0 : *forced;
    }
    const auto* saved = OutfitAssignments::GetSingleton().GetAssignment(actorId);
    // Someone Tailor keeps no outfit for, whom a mod's rules dress: an empty assignment leaves every link to the
    // rules, and where none answers they wear their own outfit.
    const SituationalAssignment none{};
    if (!saved && RuleDressed(actorId)) saved = &none;
    if (!saved) return 0;
    const auto assignment = *saved;
    if (situation == OutfitSituation::Swimming) {
        return ResolveSituationSlot(actorId, situation);
    }
    const auto wearable = WearableBy(actorId);
    auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
    // Sleep without a Sleep outfit the actor can wear falls back to the situation they'd be in out of bed: Warm
    // when they're outdoors in the cold, else the location. Warm without a Warm outfit falls back to the location.
    const bool needsLocation = situation == OutfitSituation::Sleep || situation == OutfitSituation::Warm;
    const auto location = needsLocation ? EvaluateLocationSituation(actor) : OutfitSituation::Adventuring;
    const auto besidesSleep = situation == OutfitSituation::Sleep
        ? (Tailor::Situations::IsColdOutdoors(actor) ? OutfitSituation::Warm : location) : OutfitSituation::Adventuring;
    return assignment.ResolveOutfit(situation, [this, actorId](OutfitSituation slot) {
        return ResolveRandomOutfit(actorId, slot);
    }, [&](int outfitId) {
        return OutfitLibrary::GetSingleton().IsAdventuringEligible(outfitId, assignment.adventuringArmorType, wearable);
    }, wearable, besidesSleep, location, [this, actorId](OutfitSituation slot) {
        return ActorRulePick(actorId, slot);
    }, [this, actorId](OutfitSituation slot) {
        return FactionRulePick(actorId, slot);
    });
}

// HasSituationChoice must agree with this: HasSituation is true exactly when this would return an outfit, without
// rolling today's random pick.
int SituationHandler::ResolveSituationSlot(RE::FormID actorId, OutfitSituation situation)
{
    // One link of the chain: a mod's per-NPC rule, then the person's own choice, then a faction rule they match.
    if (const int ruled = ActorRulePick(actorId, situation); ruled > 0) return ruled;
    const auto ownChoice = [&]() {
        const auto* saved = OutfitAssignments::GetSingleton().GetAssignment(actorId);
        if (!saved) return 0;
        const auto assignment = *saved;
        const int selected = assignment.GetRandomFlag(situation)
            ? ResolveRandomOutfit(actorId, situation) : assignment.GetSlot(situation);
        const auto wearable = WearableBy(actorId);
        if (!wearable(selected)) return 0;
        if (situation == OutfitSituation::Adventuring &&
            !OutfitLibrary::GetSingleton().IsAdventuringEligible(selected, assignment.adventuringArmorType, wearable)) return 0;
        return selected;
    };
    if (const int selected = ownChoice(); selected > 0) return selected;
    return FactionRulePick(actorId, situation);
}

int SituationHandler::SituationChoice(RE::FormID actorId, OutfitSituation situation)
{
    return ResolveSituationSlot(actorId, situation);
}

bool SituationHandler::HasOwnSituationChoice(RE::FormID actorId, OutfitSituation situation) const
{
    const auto* saved = OutfitAssignments::GetSingleton().GetAssignment(actorId);
    if (!saved) return false;
    const auto assignment = *saved;
    const bool random = assignment.GetRandomFlag(situation);
    const auto wearable = WearableBy(actorId);
    const int fixed = assignment.GetSlot(situation);
    const bool fixedWearable = !random && fixed > 0 && wearable(fixed) && (situation != OutfitSituation::Adventuring ||
        OutfitLibrary::GetSingleton().IsAdventuringEligible(fixed, assignment.adventuringArmorType, wearable));
    // Only the pool is read: picking from it would roll and record today's random outfit.
    return Tailor::Api::HasOwnChoice(random, fixedWearable, random && !RandomPool(actorId, situation).empty());
}

bool SituationHandler::HasSituationChoice(RE::FormID actorId, OutfitSituation situation) const
{
    // This must agree with the situation slot's resolution above, which picks: true exactly when that returns an
    // outfit, without rolling one. A mod's rule answers there too; only its pool is read.
    if (HasRuleChoice(actorId, situation)) return true;
    return HasOwnSituationChoice(actorId, situation);
}

// The category of the mod's rule that answers this situation's own link, for the Situations page's note; 0 when the
// person's own choice or nothing answers. Reads pools only, never rolls a pick.
int SituationHandler::RuleNoteCategory(RE::FormID actorId, OutfitSituation situation) const
{
    const int actorCategory = SituationRules::GetSingleton().ActorCategory(actorId, static_cast<int>(situation));
    const bool actorRule = actorCategory > 0 && !RulePool(actorId, actorCategory).empty();
    const bool playerChoice = HasOwnSituationChoice(actorId, situation);
    auto matching = MatchingFactionRules(actorId, situation);
    // Newest first, as NewestFactionPick tries them.
    std::ranges::sort(matching, [](const Tailor::Api::FactionRuleEntry& a, const Tailor::Api::FactionRuleEntry& b) { return a.sequence > b.sequence; });
    int factionCategory = 0;
    for (const auto& rule : matching) {
        if (!RulePool(actorId, rule.category).empty()) { factionCategory = rule.category; break; }
    }
    const auto source = Tailor::Api::Answering(actorRule, playerChoice, factionCategory > 0);
    if (!Tailor::Api::ShowsRuleNote(source)) return 0;
    return source == Tailor::Api::RuleSource::ActorRule ? actorCategory : factionCategory;
}

void SituationHandler::ApplyForSituation(RE::Actor* actor)
{
    if (!actor) return;
    // The player's situations have rules of their own and dress through the inventory.
    if (actor->IsPlayerRef()) {
        ApplyPlayerSituation(actor, PlayerTrigger::Automatic);
        return;
    }
    // Tailor never dresses a child; one an earlier build dressed gets their own outfit and hair back.
    if (Tailor::Children::Skip(actor)) return;

    auto& assignments = OutfitAssignments::GetSingleton();
    auto& wigAssignments = WigAssignments::GetSingleton();
    auto actorId = actor->GetFormID();
    _pendingDressRetries.erase(actorId);

    const bool overridden = ModOverrides::GetSingleton().Contains(actorId);
    auto& rules = SituationRules::GetSingleton();
    // A mod's situation rules dress them too, managed or not; where no link answers they get their own outfit back.
    // So does the rules' dressed mark alone: Tailor still owes them their own outfit (a rule's went on, and no rule
    // dresses them now), which goes back through the outfit-0 path below.
    bool hasOutfitAssignment = overridden || assignments.HasAnySituation(actorId) || assignments.GetOutfitId(actorId) > 0 ||
        RuleDressed(actorId) || rules.IsDressed(actorId);
    bool hasWigSituations = wigAssignments.HasAnySituation(actorId);
    if (!hasOutfitAssignment && !hasWigSituations && !_swimmingOverrides.contains(actorId) &&
        !_adventuringOverrides.contains(actorId)) {
        return;
    }

    if (actor->IsPlayerRef() || actor->IsDead() || !actor->Is3DLoaded()) return;
    // Defer scene actors and unsafe menus to the poll so suppressed changes replay cleanly.
    if ((!overridden && SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) ||
        IsUnsafeRestoreMenuOpen()) {
        _pendingDressRetries[actorId] = actor->GetHandle();
        return;
    }
    const bool inCombat = actor->IsInCombat();
    const int adventuringId = inCombat
        ? ResolveSituationSlot(actorId, OutfitSituation::Adventuring) : 0;
    if (ApplyAdventuringOverride(actor, adventuringId)) return;

    auto situation = EvaluateSituation(actor);
    const auto forced = ModOverrides::GetSingleton().Get(actorId);
    const bool overrideWearable = forced && WearableBy(actorId)(*forced);
    const bool onlyOwedOwnOutfit = !overridden && !assignments.HasAssignment(actorId) &&
        !RuleDressed(actorId) && rules.IsDressed(actorId);
    const bool needsWaterLandFallback = situation == OutfitSituation::Swimming && !overrideWearable &&
        (onlyOwedOwnOutfit ||
         (hasOutfitAssignment && !_currentSituations.contains(actorId) &&
          !_swimmingOverrides.contains(actorId) &&
          !HasSituationChoice(actorId, OutfitSituation::Swimming) &&
          !HasRuleChoice(actorId, OutfitSituation::Swimming)));
    if (overrideWearable || onlyOwedOwnOutfit) {
        // A mod's override is worn in water too, as on the player: the swim switch is for Tailor's own Swimming
        // outfit. A swim found underway (their own Swimming outfit was on when the override was set) ends here
        // without putting back what they wore before the water, since the override replaces it.
        _swimmingOverrides.erase(actorId);
    }
    if (!overrideWearable && !needsWaterLandFallback &&
        ApplySwimmingOverride(actor, situation == OutfitSituation::Swimming) !=
            Tailor::Situations::OutfitOverrideResult::Inactive) return;

    // Revalidate the effective selection before the same-situation cache. A
    // changed preference/pool must not retain an ineligible daily random choice.
    const auto resolveSituation = needsWaterLandFallback ? EvaluateSituation(actor, false) : situation;
    const int outfitId = overrideWearable ? *forced
        : hasOutfitAssignment ? ResolveOutfitForSituation(actorId, resolveSituation) : 0;
    const auto current = _currentSituations.find(actorId);
    const auto applied = _appliedOutfitIds.find(actorId);
    const auto cached = current != _currentSituations.end() ? std::optional{current->second} : std::nullopt;
    // Where no link answers, two people keep what they wear, so nothing goes on and nothing is recorded as applied.
    // Someone dressed only by a mod's rules whom Tailor never dressed (nothing applied, no return to their own outfit
    // waiting, no assignment or override, and no saved mark that a rule's outfit went on, since its items survive a
    // save) already wears their own outfit: a faction rule costs no equip for the members it doesn't dress. And
    // someone owed their own outfit back (the mark) while another actor of their NPC record is dressed by Tailor keeps
    // the record's outfit, which is that actor's: giving theirs back would undress them.
    const bool noLink = outfitId == 0 && !overridden && !assignments.HasAssignment(actorId);
    const bool untouched = noLink && RuleDressed(actorId) &&
        !_appliedOutfitIds.contains(actorId) && !OutfitManager::GetSingleton().IsReturningToOwnOutfit(actorId) &&
        !assignments.IsRestoreDefaultPending(actorId) && !rules.IsDressed(actorId);
    const bool recordHeld = noLink && !RuleDressed(actorId) && rules.IsDressed(actorId) && RecordDressedByAnother(actor);
    const bool keepsOutfit = untouched || recordHeld;
    // For them, what they wear is what the situation wants, so a re-evaluation in the same situation changes nothing
    // (no repeated wig step either).
    const bool outfitOn = (applied != _appliedOutfitIds.end() && applied->second == outfitId) || keepsOutfit;
    // The wig follows the situation beneath Warm, which has no wig; the rules are Tailor::Situations::DecideNpcRedress.
    const auto wigSituation = hasWigSituations ? WigSituationFor(actor, situation) : situation;
    auto redress = Tailor::Situations::DecideNpcRedress(cached, situation, outfitOn, hasWigSituations,
        hasWigSituations && WigStepDue(actorId, wigSituation));
    // Swimming never changes the wig: under an override, water reaches this step. Walking out again, they find the
    // wig of the land they walked in from, so that runs no wig step either; after a forced re-dress in the water it
    // runs the land's, as any forced re-dress does.
    if ((overrideWearable || needsWaterLandFallback) && situation == OutfitSituation::Swimming) redress.runWigStep = false;
    // An override already on stays put through Sleep and location flips. A forced re-dress, which forgets the
    // situation, puts it on again, since what was last applied may no longer be what they wear. One they no longer
    // fit dresses them by their usual rules.
    if (overridden && cached && outfitOn && ModOverrides::GetSingleton().Get(actorId) == outfitId) redress.putOutfitOn = false;
    if (!redress.dress) {
        if (redress.runWigStep) ApplySituationWig(actor, wigSituation);
        return;
    }

    // --- Outfit situational application ---
    // Those who keep what they wear (above) get nothing put on.
    if (hasOutfitAssignment && redress.putOutfitOn) {
        auto* outfit = outfitId > 0 ? OutfitStore::GetSingleton().GetOutfitById(outfitId) : nullptr;
        if (outfitId > 0 && !outfit) {
            logger::warn("ApplyForSituation: outfit id {} not found for {}", outfitId, actor->GetDisplayFullName());
            return;
        }
        const bool restored = keepsOutfit ? true : outfit
            ? OutfitManager::GetSingleton().ApplyCustomOutfit(actor, *outfit, true)
            : OutfitManager::GetSingleton().RestoreOriginalOutfit(actor, true);
        if (!restored) {
            constexpr int kMaxAutomaticRetries = 80;
            std::uint64_t retryToken = 0;
            {
                std::lock_guard lock(_automaticRetryMutex);
                if (_automaticRetryPending.contains(actorId)) {
                    return;
                }
            }

            auto& retryCount = _automaticRetryCounts[actorId];
            if (retryCount >= kMaxAutomaticRetries) {
                logger::warn(
                    "SituationHandler: OBody never reached a safe state for {} after {} retries; "
                    "leaving the situation uncached for a future event",
                    actor->GetDisplayFullName(),
                    kMaxAutomaticRetries);
                _automaticRetryCounts.erase(actorId);
                return;
            }

            ++retryCount;
            {
                std::lock_guard lock(_automaticRetryMutex);
                retryToken = ++_nextAutomaticRetryToken;
                _automaticRetryPending[actorId] = retryToken;
            }
            ScheduleAutomaticRetry(
                actor->GetHandle(), actorId, retryToken, std::chrono::milliseconds(250));
            return;
        }
        if (outfit) {
            logger::info("SituationHandler: applied outfit '{}' (id={}) on {} for situation {}",
                outfit->name, outfitId, actor->GetDisplayFullName(), static_cast<int>(situation));
        } else if (!keepsOutfit) {
            ClearRestoreDefaultPendingIfSet(actorId);
            OutfitManager::NotifyOutfitChanged(actor);
            logger::info("SituationHandler: restored original outfit on {} because no situation or generic outfit is eligible",
                actor->GetDisplayFullName());
        }
    }

    // --- Wig situational application ---
    if (redress.runWigStep) ApplySituationWig(actor, wigSituation);

    _automaticRetryCounts.erase(actorId);
    {
        std::lock_guard lock(_automaticRetryMutex);
        _automaticRetryPending.erase(actorId);
    }
    _currentSituations[actorId] = needsWaterLandFallback ? resolveSituation : situation;
    if (!keepsOutfit) _appliedOutfitIds[actorId] = outfitId;
}

// The situation's wig, in Sleep the wig of the situation besides Sleep, for Home (or Sleep beside it) the
// Town wig, else the Adventuring wig; when the NPC leaves Sleep with the Sleep wig on and none of those is
// set, the assigned wig, else their own hair. Any other change without a wig keeps the one worn.
void SituationHandler::ApplySituationWig(RE::Actor* actor, OutfitSituation situation)
{
    const auto actorId = actor->GetFormID();
    auto& wigAssignments = WigAssignments::GetSingleton();
    if (!wigAssignments.HasAnySituation(actorId)) return;
    // Whether this change can end Sleep: the wig step last ran for Sleep, or hasn't run since a load or a
    // forced re-evaluation. Fights and swims change the cached situation without this step; their restores run it.
    const auto lastWig = _wigSituations.find(actorId);
    const bool fromSleep = lastWig == _wigSituations.end() || lastWig->second == OutfitSituation::Sleep;
    _wigSituations[actorId] = situation;
    auto& wigMgr = WigManager::GetSingleton();
    const auto worn = wigAssignments.GetState(actorId);
    // A dormant assigned wig (its plugin missing) can't go on: their own hair comes back instead.
    const auto assigned = worn && worn->assignedWig.Resolve() ? worn->assignedWig : WigEntry{};
    const auto choice = Tailor::Wigs::ChooseSituationWig(situation,
        situation == OutfitSituation::Sleep ? EvaluateLocationSituation(actor) : situation, fromSleep,
        // A situation wig whose plugin is missing can't go on: as a wig to put on, it counts as none, so the next
        // in line answers.
        [&](OutfitSituation slot) {
            const auto wig = wigAssignments.GetSituationWig(actorId, slot);
            // Leaving Sleep, the stored Sleep wig still names the one worn, so the Sleep-ends fallback answers even
            // when its mod is missing; every wig that could go on is still filtered.
            if (slot == OutfitSituation::Sleep && situation != OutfitSituation::Sleep) return wig;
            return wig.Resolve() ? wig : WigEntry{};
        },
        worn ? worn->currentWig : WigEntry{}, assigned);
    if (choice.step == Tailor::Wigs::SituationWigStep::Equip) {
        wigMgr.EquipWig(actor, choice.wig);
        wigMgr.ReApplyHairColor(actor);
        wigMgr.ScheduleActorHairRetint(actor->GetHandle(), {1, 5, 12});
        logger::info("SituationHandler: applied wig '{}' on {} for situation {}",
            choice.wig.name, actor->GetDisplayFullName(), static_cast<int>(situation));
    } else if (choice.step == Tailor::Wigs::SituationWigStep::TakeOff) {
        wigMgr.TakeOffSituationWig(actor);
        logger::info("SituationHandler: Sleep is over for {}; the Sleep wig came off for their own hair",
            actor->GetDisplayFullName());
    }
}

bool SituationHandler::WigStepDue(RE::FormID actorId, OutfitSituation situation) const
{
    const auto it = _wigSituations.find(actorId);
    return it == _wigSituations.end() || it->second != situation;
}

OutfitSituation SituationHandler::WigSituationFor(RE::Actor* actor, OutfitSituation situation) const
{
    // Only Warm needs the location, which is read, and logged, only then.
    if (situation != OutfitSituation::Warm) return situation;
    return Tailor::Wigs::WigSituation(situation, EvaluateLocationSituation(actor));
}

std::optional<OutfitSnapshot> SituationHandler::CaptureReturnOutfit(RE::Actor* actor)
{
    const auto actorId = actor->GetFormID();
    auto& mgr = OutfitManager::GetSingleton();
    // A world reload has no live selection cache. Build the saved land snapshot
    // directly instead of dressing the actor right before replacing it.
    if (!_appliedOutfitIds.contains(actorId)) {
        const auto landSituation = EvaluateSituation(actor, false);
        const int landId = ResolveOutfitForSituation(actorId, landSituation);
        if (const auto* landOutfit = OutfitStore::GetSingleton().GetOutfitById(landId)) {
            return mgr.BuildCustomOutfitSnapshot(actor, *landOutfit);
        }
        if (!mgr.RestoreOriginalOutfit(actor, true)) {
            return std::nullopt;
        }
        _appliedOutfitIds[actorId] = landId;
    }
    auto snapshot = mgr.CaptureOutfitSnapshot(actor);
    if (snapshot) snapshot->outfitId = _appliedOutfitIds[actorId];
    return snapshot;
}

bool SituationHandler::ApplyAdventuringOverride(RE::Actor* actor, int outfitId)
{
    using namespace Tailor::Situations;
    const auto actorId = actor->GetFormID();
    if (outfitId <= 0 && !_adventuringOverrides.contains(actorId)) return false;

    auto& state = _adventuringOverrides[actorId];
    auto& mgr = OutfitManager::GetSingleton();
    std::optional<OutfitSituation> landAfterFight;  // where a successful restore put the NPC, out of water
    bool swimKeepsNote = false;  // the restore gave a swim the snapshot of a woken NPC's bed: the note stays for its end
    const auto result = state.Update(outfitId, [&]() {
        return CaptureReturnOutfit(actor);
    }, [&](int id) {
        // Suspend Swimming without losing its pre-water outfit. A later return
        // to water must equip Swimming again, even when its daily ID is unchanged.
        if (auto it = _swimmingOverrides.find(actorId); it != _swimmingOverrides.end()) {
            it->second.appliedId = 0;
        }
        const auto* outfit = OutfitStore::GetSingleton().GetOutfitById(id);
        return outfit && mgr.ApplyCustomOutfit(actor, *outfit, true);
    }, [&](const OutfitSnapshot& previous) {
        const auto situation = EvaluateSituation(actor);
        // A mod's override they can wear comes back when the fight ends, in place of the situation's own choice, in
        // water too: it goes on directly, and a swim the fight suspended ends without its pre-water outfit. One they
        // can't wear leaves the situation's chain to dress them.
        const auto forced = ModOverrides::GetSingleton().Get(actorId);
        const bool overrideWearable = forced && WearableBy(actorId)(*forced);
        const int situationId = overrideWearable ? *forced : ModOverrides::GetSingleton().Contains(actorId)
            ? ResolveOutfitForSituation(actorId, situation) : ResolveSituationSlot(actorId, situation);
        if (situation == OutfitSituation::Swimming && situationId > 0 && !overrideWearable) {
            auto& swimming = _swimmingOverrides[actorId];
            if (!swimming.previous) swimming.previous = previous;
            // The swim now carries the fight's snapshot, for a woken NPC that of the bed: the note goes with it, and
            // the swim's end dresses them.
            swimKeepsNote = _wokenByFight.contains(actorId);
            const auto resumed = ApplySwimmingOverride(actor, true);
            return resumed == OutfitOverrideResult::Applied || resumed == OutfitOverrideResult::Unchanged;
        }

        const auto effectiveSituation = (!overrideWearable && situation == OutfitSituation::Swimming)
            ? EvaluateSituation(actor, false) : situation;
        int restoredId = situationId;
        bool restored = false;
        if (situationId <= 0 && _wokenByFight.contains(actorId)) {
            // What they wore in bed is over: their situation's chain dresses them, as ApplyForSituation would. In water
            // without a Swimming outfit, that is the land they'd be on.
            restoredId = ResolveOutfitForSituation(actorId, effectiveSituation);
            const auto* outfit = OutfitStore::GetSingleton().GetOutfitById(restoredId);
            restored = outfit ? mgr.ApplyCustomOutfit(actor, *outfit, true) : mgr.RestoreOriginalOutfit(actor, true);
            if (restored && !outfit) {
                ClearRestoreDefaultPendingIfSet(actorId);
                OutfitManager::NotifyOutfitChanged(actor);
            }
        } else if (situationId <= 0) {
            const auto water = _swimmingOverrides.find(actorId);
            // If combat ended on shore, restore the pre-water outfit, never the
            // swimsuit captured when combat interrupted the water override.
            const auto& snapshot = water != _swimmingOverrides.end() && water->second.previous
                ? *water->second.previous : previous;
            restored = mgr.RestoreOutfitSnapshot(actor, snapshot);
            restoredId = snapshot.outfitId;
            if (restored && restoredId == 0 && !snapshot.defaultWasActorPair) {
                ClearRestoreDefaultPendingIfSet(actorId);
            }
        } else {
            const auto* outfit = OutfitStore::GetSingleton().GetOutfitById(situationId);
            restored = outfit && mgr.ApplyCustomOutfit(actor, *outfit, true);
        }
        if (!restored) return false;
        _swimmingOverrides.erase(actorId);
        _currentSituations[actorId] = effectiveSituation;
        if (situation != OutfitSituation::Swimming) landAfterFight = effectiveSituation;
        _appliedOutfitIds[actorId] = restoredId;
        return true;
    });

    if (result == OutfitOverrideResult::Inactive) {
        _adventuringOverrides.erase(actorId);
        _wokenByFight.erase(actorId);
        return false;
    }
    if (result == OutfitOverrideResult::Applied) {
        // A fight that wakes the NPC ends their Sleep look: when it's over, they're dressed for where they are.
        if (const auto it = _currentSituations.find(actorId); it != _currentSituations.end() && it->second == OutfitSituation::Sleep) {
            if (_wokenByFight.insert(actorId).second) {
                logger::info("SituationHandler: a fight woke {}; when it's over they're dressed for where they are",
                    actor->GetDisplayFullName());
            }
        }
        _currentSituations[actorId] = OutfitSituation::Adventuring;
        _appliedOutfitIds[actorId] = outfitId;
        logger::info("SituationHandler: combat Adventuring priority applied outfit {} to {}",
            outfitId, actor->GetDisplayFullName());
    } else if (result == OutfitOverrideResult::Restored) {
        _adventuringOverrides.erase(actorId);
        // A swim that took over the snapshot of a woken NPC's bed keeps the note for its own end.
        if (!swimKeepsNote) _wokenByFight.erase(actorId);
        logger::info("SituationHandler: Adventuring priority ended for {}; restored outfit {}",
            actor->GetDisplayFullName(), _appliedOutfitIds[actorId]);
        // The restore put their outfit back without the wig step: a change of situation (waking
        // included) gets its wig now, as for the player, by the situation beneath Warm.
        if (landAfterFight) {
            const auto wigSituation = WigSituationFor(actor, *landAfterFight);
            if (WigStepDue(actorId, wigSituation)) ApplySituationWig(actor, wigSituation);
        }
    }
    // Active overrides and failed restores are retried by the game-thread poll.
    return true;
}

Tailor::Situations::OutfitOverrideResult SituationHandler::ApplySwimmingOverride(RE::Actor* actor, bool inWater)
{
    using Tailor::Situations::OutfitOverrideResult;
    const auto actorId = actor->GetFormID();
    const int swimmingId = inWater ? ResolveOutfitForSituation(actorId, OutfitSituation::Swimming) : 0;
    auto it = _swimmingOverrides.find(actorId);
    if (it == _swimmingOverrides.end() && swimmingId <= 0) {
        // Entering water without a Swimming choice must leave clothing and wigs alone.
        return inWater ? OutfitOverrideResult::Unchanged : OutfitOverrideResult::Inactive;
    }
    auto& state = _swimmingOverrides[actorId];
    auto& mgr = OutfitManager::GetSingleton();
    const int previousId = state.previous ? state.previous->outfitId : 0;
    std::optional<int> wokenLandId;  // what the end of a woken NPC's swim dressed them in, in place of the snapshot's outfit
    const auto result = state.Update(swimmingId, [&]() -> std::optional<OutfitSnapshot> {
        return CaptureReturnOutfit(actor);
    }, [&](int id) {
        const auto* outfit = OutfitStore::GetSingleton().GetOutfitById(id);
        return outfit && mgr.ApplyCustomOutfit(actor, *outfit, true);
    }, [&](const OutfitSnapshot& snapshot) {
        // A fight that woke the NPC handed the swim its snapshot of the bed: dress them for where they are instead.
        if (!_wokenByFight.contains(actorId)) {
            const bool restored = mgr.RestoreOutfitSnapshot(actor, snapshot);
            if (restored && snapshot.outfitId == 0 && !snapshot.defaultWasActorPair) {
                ClearRestoreDefaultPendingIfSet(actorId);
            }
            return restored;
        }
        wokenLandId = ResolveOutfitForSituation(actorId, EvaluateSituation(actor, false));
        const auto* outfit = OutfitStore::GetSingleton().GetOutfitById(*wokenLandId);
        const bool restored = outfit ? mgr.ApplyCustomOutfit(actor, *outfit, true) : mgr.RestoreOriginalOutfit(actor, true);
        if (restored && !outfit) {
            ClearRestoreDefaultPendingIfSet(actorId);
            OutfitManager::NotifyOutfitChanged(actor);
        }
        return restored;
    });

    if (result == OutfitOverrideResult::Inactive) {
        _swimmingOverrides.erase(actorId);
        return inWater ? OutfitOverrideResult::Unchanged : OutfitOverrideResult::Inactive;
    }
    if (result == OutfitOverrideResult::Applied) {
        _currentSituations[actorId] = OutfitSituation::Swimming;
        _appliedOutfitIds[actorId] = swimmingId;
        logger::info("Swimming: applied outfit {} to {}", swimmingId, actor->GetDisplayFullName());
    } else if (result == OutfitOverrideResult::Restored) {
        _swimmingOverrides.erase(actorId);
        _wokenByFight.erase(actorId);
        const auto land = EvaluateSituation(actor, false);
        _currentSituations[actorId] = land;
        _appliedOutfitIds[actorId] = wokenLandId.value_or(previousId);
        if (wokenLandId) {
            logger::info("Swimming: {} left the water after a fight woke them; dressed for where they are (outfit {})",
                actor->GetDisplayFullName(), *wokenLandId);
        } else {
            logger::info("Swimming: restored pre-water outfit {} on {}", previousId, actor->GetDisplayFullName());
        }
        // As after a fight: a change of situation beneath Warm gets its wig now (never while still in water).
        if (!inWater) {
            if (const auto wigSituation = WigSituationFor(actor, land); WigStepDue(actorId, wigSituation)) ApplySituationWig(actor, wigSituation);
        }
    }
    // Retry on the existing 250 ms game-thread poll, preserving the snapshot.
    // Do not immediately overwrite a restored outfit with a new land selection.
    return result;
}

OutfitSituation SituationHandler::GetCachedSituation(RE::FormID actorId) const
{
    auto it = _currentSituations.find(actorId);
    return it != _currentSituations.end() ? it->second : OutfitSituation::Adventuring;
}

std::optional<int> SituationHandler::GetAppliedOutfitId(RE::FormID actorId) const
{
    const auto it = _appliedOutfitIds.find(actorId);
    return it != _appliedOutfitIds.end() ? std::optional{it->second} : std::nullopt;
}

bool SituationHandler::DressedBySituations(RE::FormID actorId) const
{
    return ModOverrides::GetSingleton().Contains(actorId) || OutfitAssignments::GetSingleton().HasAnySituation(actorId) ||
        _swimmingOverrides.contains(actorId) || _adventuringOverrides.contains(actorId) || RuleDressed(actorId);
}

int SituationHandler::CurrentOutfitId(RE::Actor* actor) const
{
    if (!actor) return 0;
    if (actor->IsPlayerRef()) return Tailor::Player::PlayerWardrobe::GetSingleton().WornOutfitId();
    const auto actorId = actor->GetFormID();
    // What the situation flow last put on, for an NPC it dresses. Tailor's screens put a regular outfit on outside
    // it, so for anyone else what it last applied may be stale, and their regular outfit below is what they wear.
    // OutfitPending goes by the same rule.
    if (DressedBySituations(actorId)) {
        if (const auto applied = GetAppliedOutfitId(actorId)) return *applied;
    }
    // Not dressed by Tailor yet, as when they weren't loaded when it was set: an override they can wear goes
    // on as soon as it can.
    const int sex = OutfitManager::GetNpcSex(actor);
    if (const auto forced = ModOverrides::GetSingleton().Get(actorId); forced && OutfitStore::GetSingleton().Fits(*forced, sex)) {
        return *forced;
    }
    // A regular outfit alone can go on outside the situation flow, which records the rest.
    const auto* saved = OutfitAssignments::GetSingleton().GetAssignment(actorId);
    if (!saved) return 0;
    const auto assignment = *saved;
    if (assignment.HasAnySituation() || assignment.outfitId <= 0) return 0;
    return OutfitStore::GetSingleton().Fits(assignment.outfitId, sex) ? assignment.outfitId : 0;
}

bool SituationHandler::OutfitPending(RE::Actor* actor) const
{
    if (!actor || actor->IsPlayerRef()) return false;
    const auto actorId = actor->GetFormID();
    // CurrentOutfitId's rule: only an NPC the situation flow dresses waits for it, until it records what it put on.
    if (!DressedBySituations(actorId) || GetAppliedOutfitId(actorId)) return false;
    // As CurrentOutfitId: an override they can wear is known before it goes on.
    const auto forced = ModOverrides::GetSingleton().Get(actorId);
    if (forced && OutfitStore::GetSingleton().Fits(*forced, OutfitManager::GetNpcSex(actor))) return false;
    // Their situation's outfit goes on through the situation flow, which records it; so does what a mod's rules give.
    // Someone dressed only by rules whom Tailor left in their own outfit has a situation and nothing applied: their
    // own outfit is known.
    return OutfitAssignments::GetSingleton().HasAnySituation(actorId) ||
        (RuleDressed(actorId) && !_currentSituations.contains(actorId));
}

void SituationHandler::SetCachedSituation(RE::FormID actorId, OutfitSituation situation)
{
    _currentSituations[actorId] = situation;
}

void SituationHandler::ClearCachedSituation(RE::FormID actorId)
{
    _currentSituations.erase(actorId);
    _wigSituations.erase(actorId);
    _appliedOutfitIds.erase(actorId);
    _automaticRetryCounts.erase(actorId);
    {
        std::lock_guard lock(_automaticRetryMutex);
        _automaticRetryPending.erase(actorId);
    }
    _pendingDressRetries.erase(actorId);
}

void SituationHandler::ClearOutfitOverrides(RE::FormID actorId)
{
    // The player keeps no overrides; Reset forgets the look their situations put on.
    if (actorId == Tailor::Player::kPlayerRef) {
        _player.applied.reset();
        return;
    }
    _swimmingOverrides.erase(actorId);
    _adventuringOverrides.erase(actorId);
    _wokenByFight.erase(actorId);
    _observedSleepStates.erase(actorId);
    _observedWaterStates.erase(actorId);
    _observedCombatStates.erase(actorId);
    _observedColdStates.erase(actorId);
    ClearCachedSituation(actorId);
}

std::vector<RE::FormID> SituationHandler::ForgetOutfit(int outfitId)
{
    std::unordered_set<RE::FormID> actorIds;
    for (const auto& [actorId, applied] : _appliedOutfitIds) {
        if (applied == outfitId) actorIds.insert(actorId);
    }
    for (const auto* overrides : {&_swimmingOverrides, &_adventuringOverrides}) {
        for (const auto& [actorId, state] : *overrides) {
            if (state.appliedId == outfitId || (state.previous && state.previous->outfitId == outfitId)) actorIds.insert(actorId);
        }
    }
    for (const auto actorId : actorIds) ClearOutfitOverrides(actorId);
    return {actorIds.begin(), actorIds.end()};
}

void SituationHandler::ForgetDress(RE::FormID actorId)
{
    const auto applied = _appliedOutfitIds.find(actorId);
    const std::optional<int> previousId = applied != _appliedOutfitIds.end()
        ? std::optional{applied->second} : std::nullopt;
    ClearCachedSituation(actorId);
    // Keep the last actual selection available for a first water snapshot.
    // Clearing the situation cache is sufficient to force normal reapplication.
    if (previousId) _appliedOutfitIds[actorId] = *previousId;
    if (auto it = _swimmingOverrides.find(actorId); it != _swimmingOverrides.end()) {
        it->second.appliedId = 0;
    }
    if (auto it = _adventuringOverrides.find(actorId); it != _adventuringOverrides.end()) {
        it->second.appliedId = 0;
    }
}

void SituationHandler::ForceApplyForSituation(RE::Actor* actor)
{
    if (!actor) {
        logger::warn("ForceApplyForSituation: actor is null");
        return;
    }
    // Tailor's own actions dress the player at once: for their situation, else the regular outfit. Clearing
    // the last situation ends their state now, not at the first poll after Tailor closes, or a Sleep outfit
    // set again in this session would find the old wake-up note.
    if (actor->IsPlayerRef()) {
        if (!PlayerHasSituations()) ForgetPlayerSituationState();
        OutfitManager::GetSingleton().ReconcilePlayer();
        return;
    }
    logger::info("ForceApplyForSituation: forcing re-evaluation for {}", actor->GetDisplayFullName());
    ForgetDress(actor->GetFormID());
    ApplyForSituation(actor);
}

bool SituationHandler::OnDressAudited(RE::ActorHandle handle, RE::FormID actorId, bool complete, bool automatic)
{
    // The equipment audit's verdict a second after a dress (Tailor::Situations::JudgeDressAudit): unworn pieces
    // after an automatic dress mean it didn't take (a dress made as an actor loads in can be undone by the
    // engine's own equipment pass), so it is forgotten and made again, kDressRetries times in a row at most.
    const auto run = _dressRetries.find(actorId);
    const auto verdict = Tailor::Situations::JudgeDressAudit(complete, automatic, run != _dressRetries.end() ? run->second : 0);
    if (verdict.retries == 0) _dressRetries.erase(actorId);
    else _dressRetries[actorId] = verdict.retries;
    const auto ref = std::as_const(handle).get();
    const char* name = ref ? ref->GetDisplayFullName() : "an NPC";
    if (verdict.giveUp) {
        logger::warn("SituationHandler: {}'s outfit pieces stayed unworn after {} re-dresses; left as the engine dressed them",
            name, Tailor::Situations::kDressRetries);
    }
    if (verdict.forget) {
        logger::info("SituationHandler: {}'s outfit pieces were not on a second after the dress; dressing them again ({}/{})",
            name, verdict.retries, Tailor::Situations::kDressRetries);
    }
    if (verdict.forget) ForgetDress(actorId);
    if (verdict.retry) ScheduleDressRetry(handle, Tailor::Situations::kDressRetryDelay);
    return verdict.retry;
}

void SituationHandler::ResetForGameLoad()
{
    _sleepMonitoringEnabled.store(false);
    sSituationGeneration.fetch_add(1);
    _observedSleepStates.clear();
    _observedWaterStates.clear();
    _swimmingOverrides.clear();
    _adventuringOverrides.clear();
    _wokenByFight.clear();
    _observedCombatStates.clear();
    _observedColdStates.clear();
    _currentSituations.clear();
    _wigSituations.clear();
    _appliedOutfitIds.clear();
    _dressRetries.clear();
    _pendingDressRetries.clear();
    _automaticRetryCounts.clear();
    {
        std::lock_guard lock(_automaticRetryMutex);
        _automaticRetryPending.clear();
    }
    _randomStates.clear();
    _rulePickStates.clear();
    _factionMatched.clear();
    _matchedRecords.clear();
    _sharedBaseLogged.clear();
    _factionScanPolls = 0;
    // The first poll after a load scans at once, so the faction members are matched before anyone the dressed mark
    // brings into the poll is given their own outfit back.
    _factionScanRequested.store(true);
    _player = {};
    SituationWeapons::GetSingleton().ShowAll();
    // Everyone seen after the load is a first sighting, which sends no event.
    Tailor::Api::ForgetEvents();
    logger::info("SituationHandler: cleared runtime situation state for game load");
}

void SituationHandler::StartSleepMonitoring()
{
    _sleepMonitoringEnabled.store(true);
    if (_sleepMonitor.joinable()) return;

    _sleepMonitor = std::jthread([this](std::stop_token stop) {
        while (!stop.stop_requested()) {
            try {
                std::this_thread::sleep_for(std::chrono::milliseconds(250));
                if (stop.stop_requested()) return;
                if (!_sleepMonitoringEnabled.load() || _sleepPollPending.exchange(true)) continue;

                auto* taskInterface = SKSE::GetTaskInterface();
                if (!taskInterface) {
                    _sleepPollPending.store(false);
                    continue;
                }

                const auto generation = sSituationGeneration.load();
                try {
                    taskInterface->AddTask([this, generation]() {
                        _sleepPollPending.store(false);
                        if (generation != sSituationGeneration.load() || !_sleepMonitoringEnabled.load()) return;
                        try {
                            PollSleepStates();
                        } catch (const std::exception& e) {
                            logger::error("SituationHandler: uncaught exception in PollSleepStates: {}", e.what());
                        } catch (...) {
                            logger::error("SituationHandler: unknown exception in PollSleepStates");
                        }
                    });
                } catch (const std::exception& e) {
                    _sleepPollPending.store(false);
                    logger::error("SituationHandler: failed to queue sleep poll: {}", e.what());
                } catch (...) {
                    _sleepPollPending.store(false);
                    logger::error("SituationHandler: unknown error queueing sleep poll");
                }
            } catch (const std::exception& e) {
                logger::error("SituationHandler: sleep monitor loop error: {}", e.what());
            } catch (...) {
                logger::error("SituationHandler: unknown sleep monitor loop error");
            }
        }
    });
}

void SituationHandler::PollSleepStates()
{
    auto* ui = RE::UI::GetSingleton();
    if (!ui || ui->GameIsPaused() || ui->IsMenuOpen(RE::MainMenu::MENU_NAME) ||
        ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
        ui->IsMenuOpen(RE::RaceSexMenu::MENU_NAME) ||
        TailorUI::GetSingleton().IsOpen()) return;
    // The player first: dressed at once, by rules of their own.
    PollPlayer();

    // People a mod's situation rules dress: scan first so faction matches are current before retries drain.
    ScanFactionRules();

    std::unordered_set<RE::FormID> replayedRetries;
    std::unordered_set<RE::FormID> restoredOverrides;
    if (!_pendingDressRetries.empty()) {
        auto retries = std::move(_pendingDressRetries);
        _pendingDressRetries.clear();
        for (const auto& [id, handle] : retries) {
            if (const auto ref = handle.get(); ref && ref->Is3DLoaded() && !ref->IsPlayerRef() && !ref->IsDead()) {
                const bool hadOverride = _swimmingOverrides.contains(id) || _adventuringOverrides.contains(id);
                ApplyForSituation(ref.get());
                if (!_pendingDressRetries.contains(id)) {
                    replayedRetries.insert(id);
                    if (hadOverride && !_swimmingOverrides.contains(id) && !_adventuringOverrides.contains(id)) {
                        restoredOverrides.insert(id);
                    }
                }
            }
        }
    }

    std::unordered_set<RE::FormID> actorIds;
    OutfitAssignments::GetSingleton().CollectSituationActors(actorIds);
    WigAssignments::GetSingleton().CollectSituationActors(actorIds);
    for (const auto& [id, state] : _swimmingOverrides) {
        (void)state;
        actorIds.insert(id);  // Finish restoration even after the Swimming assignment is cleared.
    }
    for (const auto& [id, state] : _adventuringOverrides) {
        (void)state;
        actorIds.insert(id);  // Finish combat restoration after assignments are cleared.
    }
    // People a mod's override dresses, managed or not: their fights must be seen.
    for (const auto id : ModOverrides::GetSingleton().Actors()) actorIds.insert(id);
    // People a mod's situation rules dress: per-NPC rules, and the NPCs the faction scan matched.
    for (const auto id : SituationRules::GetSingleton().RuleActors()) actorIds.insert(id);
    actorIds.insert(_factionMatched.begin(), _factionMatched.end());
    // And people Tailor still owes their own outfit (the rules' dressed mark, saved with the game): when they load,
    // the situation flow gives it back once they have settled, unless a rule dresses them again.
    for (const auto id : SituationRules::GetSingleton().DressedActors()) actorIds.insert(id);
    // Children are never polled: no situation outfit, Hide Weapons, Hide Helmets or change event for them. Their
    // release happens on the other paths, since nothing the poll calls may log every poll.
    std::erase_if(actorIds, [](RE::FormID id) {
        const auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        return actor && actor->IsChild();
    });

    std::erase_if(_observedSleepStates, [&actorIds](const auto& entry) {
        return !actorIds.contains(entry.first);
    });
    std::erase_if(_observedWaterStates, [&actorIds](const auto& entry) {
        return !actorIds.contains(entry.first);
    });
    std::erase_if(_observedCombatStates, [&actorIds](const auto& entry) {
        return !actorIds.contains(entry.first);
    });
    std::erase_if(_observedColdStates, [&actorIds](const auto& entry) {
        return !actorIds.contains(entry.first);
    });
    // The weather turns for everyone at once: their re-dresses are spread 50 ms apart.
    std::vector<RE::ActorHandle> coldChanges;
    // Freshly loaded actors settle before their first dress (Tailor::Situations::kArrivalSettle), 50 ms apart too.
    std::vector<RE::ActorHandle> arrivals;
    for (auto id : actorIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor && (id >> 24) == 0xFF) {
            ClearOutfitOverrides(id);
            _dressRetries.erase(id);
            _randomStates.erase(id);
            _rulePickStates.erase(id);
            SituationRules::GetSingleton().ForgetDressed(id);
            OutfitManager::GetSingleton().ForgetReturnToOwnOutfit(id);
            continue;
        }
        if (actor && actor->IsDead()) {
            ClearOutfitOverrides(id);
            _dressRetries.erase(id);
            _rulePickStates.erase(id);
            if ((id >> 24) == 0xFF) {
                _randomStates.erase(id);
                SituationRules::GetSingleton().ForgetDressed(id);
                OutfitManager::GetSingleton().ForgetReturnToOwnOutfit(id);
            }
            continue;
        }
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef()) {
            _observedSleepStates.erase(id);
            _observedWaterStates.erase(id);
            _observedCombatStates.erase(id);
            _observedColdStates.erase(id);
            continue;
        }
        // Skip polling transitions during a scene so changes are picked up once it ends.
        if (!ModOverrides::GetSingleton().Contains(id) &&
            SceneCompat::GetSingleton().ShouldSuppressAutoDress(actor)) {
            continue;
        }
        const bool inCombat = actor->IsInCombat();
        auto [combatIt, combatInserted] = _observedCombatStates.try_emplace(id, inCombat);
        const bool combatChanged = combatInserted || combatIt->second != inCombat;
        combatIt->second = inCombat;

        const bool sleeping = IsSleepSituation(actor);
        const bool inWater = Tailor::Situations::IsInWater(
            actor->GetWaterHeight(), actor->GetPosition().z, actor->AsActorState()->IsSwimming());
        auto [waterIt, waterInserted] = _observedWaterStates.try_emplace(id, inWater);
        const bool wasInWater = waterInserted ? GetCachedSituation(id) == OutfitSituation::Swimming : waterIt->second;
        waterIt->second = inWater;
        auto [it, inserted] = _observedSleepStates.try_emplace(id, sleeping);
        const bool wasSleeping = inserted ? GetCachedSituation(id) == OutfitSituation::Sleep : it->second;
        if (!restoredOverrides.contains(id)) it->second = sleeping;
        // Outdoors in the cold, held while a swim or a fight lasts (Tailor::Situations::ObserveCold).
        const bool cold = Tailor::Situations::IsColdOutdoors(actor);
        const auto seenCold = _observedColdStates.find(id);
        const auto coldSeen = Tailor::Situations::ObserveCold(
            seenCold != _observedColdStates.end() ? std::optional{seenCold->second} : std::nullopt,
            GetCachedSituation(id) == OutfitSituation::Warm, cold,
            _swimmingOverrides.contains(id) || _adventuringOverrides.contains(id) || restoredOverrides.contains(id));
        if (coldSeen.record) _observedColdStates[id] = cold;
        if (replayedRetries.contains(id)) continue;
        if (combatInserted && !_swimmingOverrides.contains(id) && !_adventuringOverrides.contains(id)) {
            // The poll's first look at them since they loaded: a dress made as an actor loads in can be undone by
            // the engine's own equipment pass (nine of nine pieces unworn a second later in the 2026-11-06 log),
            // so they settle first; the states recorded above hold meanwhile, so nothing dresses them twice.
            logger::info("SituationHandler: {} has loaded; dressing them once they have settled", actor->GetDisplayFullName());
            arrivals.push_back(actor->GetHandle());
        } else if (wasSleeping != sleeping || wasInWater != inWater || _swimmingOverrides.contains(id) ||
            combatChanged || _adventuringOverrides.contains(id)) {
            if (combatChanged) {
                logger::info("SituationHandler: {} combat state={}", actor->GetDisplayFullName(), inCombat);
            }
            if (wasSleeping != sleeping) {
                logger::info("SituationHandler: {} sleep transition {} -> {} (nativeState={})",
                    actor->GetDisplayFullName(), wasSleeping, sleeping, static_cast<int>(Tailor::Situations::ReadSleepState(actor)));
            }
            if (wasInWater != inWater) {
                logger::info("Swimming: {} water transition {} -> {}", actor->GetDisplayFullName(), wasInWater, inWater);
            }
            ApplyForSituation(actor);
        } else if (coldSeen.changed) {
            logger::info("Warm: {} {} outdoors in the cold", actor->GetDisplayFullName(), cold ? "is" : "is no longer");
            coldChanges.push_back(actor->GetHandle());
        }
    }
    long long delay = 0;
    for (const auto handle : coldChanges) {
        ScheduleDelayedActorEval(handle, std::chrono::milliseconds(delay));
        delay += 50;
    }
    long long settle = 0;
    for (const auto handle : arrivals) {
        ScheduleDelayedActorEval(handle, Tailor::Situations::kArrivalSettle + std::chrono::milliseconds(settle));
        settle += 50;
    }
    UpdateSituationWeapons(actorIds);
    UpdateSituationHelmets(actorIds);
    // Last, so the events tell what this poll left everyone in.
    Tailor::Api::PollEvents(actorIds);
}

void SituationHandler::EvaluateAllAssignedActors()
{
    auto allAssignments = OutfitAssignments::GetSingleton().GetAll();

    // Collect all actors that need evaluation
    std::vector<RE::ActorHandle> batch;
    int total = 0;

    for (auto& [actorId, sa] : allAssignments) {
        if (!sa.HasAnySituation()) continue;
        total++;

        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef()) continue;

        batch.push_back(actor->GetHandle());
    }

    // Also evaluate actors with wig-only situational assignments
    auto allWigSituations = WigAssignments::GetSingleton().GetAllSituational();
    for (auto& [actorId, wsa] : allWigSituations) {
        if (!wsa.HasAnySituation()) continue;
        if (allAssignments.count(actorId) && allAssignments[actorId].HasAnySituation()) continue;
        total++;

        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef()) continue;

        batch.push_back(actor->GetHandle());
    }

    // And people a mod's override dresses, managed or not, once each.
    for (const auto actorId : ModOverrides::GetSingleton().Actors()) {
        if (allAssignments.count(actorId) && allAssignments[actorId].HasAnySituation()) continue;
        if (allWigSituations.count(actorId) && allWigSituations[actorId].HasAnySituation()) continue;
        total++;

        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef() || actor->IsDead()) continue;

        batch.push_back(actor->GetHandle());
    }

    // And people a mod's situation rules dress, once each.
    std::unordered_set<RE::FormID> ruled(_factionMatched.begin(), _factionMatched.end());
    for (const auto actorId : SituationRules::GetSingleton().RuleActors()) ruled.insert(actorId);
    for (const auto actorId : ruled) {
        if (allAssignments.count(actorId) && allAssignments[actorId].HasAnySituation()) continue;
        if (allWigSituations.count(actorId) && allWigSituations[actorId].HasAnySituation()) continue;
        if (ModOverrides::GetSingleton().Contains(actorId)) continue;
        total++;

        auto* actor = RE::TESForm::LookupByID<RE::Actor>(actorId);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef() || actor->IsDead()) continue;

        batch.push_back(actor->GetHandle());
    }

    if (batch.empty()) {
        if (total > 0) {
            logger::info("EvaluateAllAssignedActors: 0/{} actors loaded", total);
        }
        return;
    }

    // Stagger evaluations to avoid overwhelming SKEE body morph pipeline
    constexpr int32_t kStaggerMs = 50;
    const auto generation = sSituationGeneration.load();

    for (size_t i = 0; i < batch.size(); i++) {
        const auto handle = batch[i];
        Tailor::Delayed::AddTask(
            std::chrono::milliseconds(static_cast<int64_t>(i) * kStaggerMs),
            [handle, generation]() {
                if (generation != sSituationGeneration.load()) return;
                auto ptr = handle.get();
                if (!ptr) return;
                SituationHandler::GetSingleton()->ApplyForSituation(ptr.get());
            });
    }

    logger::info("EvaluateAllAssignedActors: staggered {}/{} actors ({}ms apart)",
        batch.size(), total, kStaggerMs);
}

RE::BSEventNotifyControl SituationHandler::ProcessEvent(
    const RE::TESActorLocationChangeEvent* event,
    RE::BSTEventSource<RE::TESActorLocationChangeEvent>*)
{
    try {
        if (!event) return RE::BSEventNotifyControl::kContinue;

        auto* ref = event->actor.get();
        if (!ref) return RE::BSEventNotifyControl::kContinue;

        auto* actor = ref->As<RE::Actor>();
        if (!actor) return RE::BSEventNotifyControl::kContinue;

        if (actor->IsPlayerRef()) {
            // Player changed location - re-evaluate ALL actors with situational assignments
            auto* loc = actor->GetCurrentLocation();
            logger::info("SituationHandler: player location changed to '{}'",
                loc ? loc->GetFullName() : "null");
            const auto generation = sSituationGeneration.load();
            QueueGameTask([generation]() {
                if (generation != sSituationGeneration.load()) return;
                // The player is dressed at once; NPCs keep their staggered queue.
                auto* handler = SituationHandler::GetSingleton();
                handler->ApplyForSituation(RE::PlayerCharacter::GetSingleton());
                handler->EvaluateAllAssignedActors();
            });
            // Delayed re-evaluation for followers that haven't loaded 3D yet
            ScheduleDelayedEval(std::chrono::seconds(3));
            return RE::BSEventNotifyControl::kContinue;
        }

        // A mod's situation rules may dress them too: a per-NPC rule, or any faction rule, since whether the scan matched
        // them is the game thread's to read; ApplyForSituation leaves anyone Tailor doesn't dress alone.
        const auto& rules = SituationRules::GetSingleton();
        if (!OutfitAssignments::GetSingleton().HasAnySituation(actor->GetFormID()) &&
            !WigAssignments::GetSingleton().HasAnySituation(actor->GetFormID()) &&
            !rules.HasActorRules(actor->GetFormID()) && !rules.HasFactionRules()) {
            return RE::BSEventNotifyControl::kContinue;
        }

        auto handle = actor->GetHandle();
        const auto generation = sSituationGeneration.load();
        QueueGameTask([handle, generation]() {
            if (generation != sSituationGeneration.load()) return;
            auto actorPtr = handle.get();
            if (!actorPtr) return;
            auto* a = actorPtr.get();
            if (!a->Is3DLoaded()) return;

            SituationHandler::GetSingleton()->ApplyForSituation(a);
        });
    } catch (const std::exception& e) {
        logger::error("SituationHandler: uncaught exception in TESActorLocationChangeEvent: {}", e.what());
    } catch (...) {
        logger::error("SituationHandler: unknown exception in TESActorLocationChangeEvent");
    }

    return RE::BSEventNotifyControl::kContinue;
}

void SituationHandler::ScheduleDelayedEval(std::chrono::milliseconds delay)
{
    const auto generation = sSituationGeneration.load();
    Tailor::Delayed::AddTask(delay, [generation]() {
        if (generation != sSituationGeneration.load()) return;
        SituationHandler::GetSingleton()->EvaluateAllAssignedActors();
    });
}

void SituationHandler::ScheduleDelayedActorEval(RE::ActorHandle handle, std::chrono::milliseconds delay)
{
    const auto generation = sSituationGeneration.load();
    Tailor::Delayed::AddTask(delay, [handle, generation]() {
        if (generation != sSituationGeneration.load()) return;
        auto ptr = handle.get();
        if (!ptr) return;
        auto* actor = ptr.get();
        if (!actor->Is3DLoaded()) return;
        SituationHandler::GetSingleton()->ApplyForSituation(actor);
    });
}

void SituationHandler::ScheduleDressRetry(RE::ActorHandle handle, std::chrono::milliseconds delay)
{
    const auto generation = sSituationGeneration.load();
    Tailor::Delayed::AddTask(delay, [handle, generation]() {
        if (generation != sSituationGeneration.load()) return;
        // Under the open interface record the pending retry so the poll, which waits for Tailor to close,
        // dresses them once it shuts.
        if (TailorUI::GetSingleton().IsOpen()) {
            if (const auto ptr = handle.get()) {
                SituationHandler::GetSingleton()->_pendingDressRetries[ptr->GetFormID()] = handle;
            }
            return;
        }
        auto ptr = handle.get();
        if (!ptr) return;
        auto* actor = ptr.get();
        if (!actor->Is3DLoaded()) return;
        SituationHandler::GetSingleton()->ApplyForSituation(actor);
    });
}

void SituationHandler::ScheduleAutomaticRetry(
    RE::ActorHandle handle,
    RE::FormID actorId,
    std::uint64_t token,
    std::chrono::milliseconds delay)
{
    const auto generation = sSituationGeneration.load();
    auto armed = std::make_shared<std::atomic_bool>(true);
    std::shared_ptr<void> retryGuard(nullptr, [actorId, token, generation, armed](void*) {
        if (!armed->load(std::memory_order_acquire)) return;
        try {
            if (generation != sSituationGeneration.load()) return;
            auto* handler = SituationHandler::GetSingleton();
            std::lock_guard lock(handler->_automaticRetryMutex);
            const auto it = handler->_automaticRetryPending.find(actorId);
            if (it != handler->_automaticRetryPending.end() && it->second == token) {
                handler->_automaticRetryPending.erase(it);
            }
        } catch (...) {
        }
    });
    Tailor::Delayed::AddTask(delay, [handle, actorId, token, generation, armed, retryGuard]() {
        if (generation != sSituationGeneration.load()) {
            armed->store(false, std::memory_order_release);
            return;
        }

        auto* handler = SituationHandler::GetSingleton();
        {
            std::lock_guard lock(handler->_automaticRetryMutex);
            const auto it = handler->_automaticRetryPending.find(actorId);
            if (it != handler->_automaticRetryPending.end() && it->second == token) {
                handler->_automaticRetryPending.erase(it);
            }
        }
        armed->store(false, std::memory_order_release);
        auto ptr = handle.get();
        if (!ptr) return;

        auto* actor = ptr.get();
        if (actor->Is3DLoaded()) {
            handler->ApplyForSituation(actor);
        }
    });
}

RE::BSEventNotifyControl SituationHandler::ProcessEvent(
    const RE::TESFurnitureEvent* event,
    RE::BSTEventSource<RE::TESFurnitureEvent>*)
{
    try {
        if (!event) return RE::BSEventNotifyControl::kContinue;

        auto* ref = event->actor.get();
        if (!ref) return RE::BSEventNotifyControl::kContinue;

        auto* actor = ref->As<RE::Actor>();
        // The player's bed: their situation is re-read on the game thread when they get in, and
        // 2 seconds after they get up, as for NPCs; the poll also sees the sleep state.
        if (actor && actor->IsPlayerRef()) {
            if (event->type == RE::TESFurnitureEvent::FurnitureEventType::kEnter) {
                const auto generation = sSituationGeneration.load();
                QueueGameTask([generation]() {
                    if (generation != sSituationGeneration.load()) return;
                    SituationHandler::GetSingleton()->ApplyForSituation(RE::PlayerCharacter::GetSingleton());
                });
            } else {
                ScheduleDelayedActorEval(actor->GetHandle(), std::chrono::seconds(2));
            }
            return RE::BSEventNotifyControl::kContinue;
        }
        if (!actor || actor->IsPlayerRef()) return RE::BSEventNotifyControl::kContinue;

        auto formId = actor->GetFormID();
        if (!OutfitAssignments::GetSingleton().HasAnySituation(formId) &&
            !WigAssignments::GetSingleton().HasAnySituation(formId)) {
            return RE::BSEventNotifyControl::kContinue;
        }

        bool entering = (event->type == RE::TESFurnitureEvent::FurnitureEventType::kEnter);
        auto sleepState = Tailor::Situations::ReadSleepState(actor);
        logger::info("SituationHandler: {} {} furniture (sleepState={})",
            actor->GetDisplayFullName(), entering ? "entered" : "exited",
            static_cast<int>(sleepState));

        auto handle = actor->GetHandle();
        if (entering) {
            // Re-read current state on the game thread. A queued event must not force
            // Sleep after an interrupted entry, or duplicate a swap made by the poll.
            const auto generation = sSituationGeneration.load();
            QueueGameTask([handle, generation]() {
                if (generation != sSituationGeneration.load()) return;
                auto ptr = handle.get();
                if (!ptr) return;
                auto* a = ptr.get();
                if (!a->Is3DLoaded() || a->IsDead()) return;
                SituationHandler::GetSingleton()->ApplyForSituation(a);
            });
        } else {
            // Retain the delayed exit check; polling also catches long/custom exits.
            ScheduleDelayedActorEval(handle, std::chrono::seconds(2));
        }
    } catch (const std::exception& e) {
        logger::error("SituationHandler: uncaught exception in TESFurnitureEvent: {}", e.what());
    } catch (...) {
        logger::error("SituationHandler: unknown exception in TESFurnitureEvent");
    }
    return RE::BSEventNotifyControl::kContinue;
}

// --- Sleep/Wait menu close - re-roll randomized situations after time skip ---
//
// The day-change check inside ApplyForSituation only fires when the situation
// is re-evaluated (location change, cell load, furniture event). The wait/sleep
// menu skips game days but doesn't trigger any of those events on its own, so
// randomized outfits would only re-roll on the next location transition.
// Listening for the SleepWaitMenu close lets us re-evaluate immediately after
// the time skip completes.
RE::BSEventNotifyControl SituationHandler::ProcessEvent(
    const RE::MenuOpenCloseEvent* event,
    RE::BSTEventSource<RE::MenuOpenCloseEvent>*)
{
    try {
        if (!event) return RE::BSEventNotifyControl::kContinue;

        if (event->menuName == RE::LoadingMenu::MENU_NAME) {
            if (event->opening) {
                OBodyCompat::GetSingleton().OnLoadingMenuOpened();
            } else {
                OBodyCompat::GetSingleton().OnLoadingMenuClosed();
            }
            return RE::BSEventNotifyControl::kContinue;
        }

        if (event->opening) return RE::BSEventNotifyControl::kContinue;

        // "Sleep/Wait Menu" matches RE::SleepWaitMenu::MENU_NAME
        if (event->menuName != RE::SleepWaitMenu::MENU_NAME) {
            return RE::BSEventNotifyControl::kContinue;
        }

        logger::info("SituationHandler: Sleep/Wait menu closed, re-evaluating assignments");

        // Defer to the SKSE task thread; the menu close fires on the UI thread
        // and we need game-thread access to actor data.
        const auto generation = sSituationGeneration.load();
        QueueGameTask([generation]() {
            if (generation != sSituationGeneration.load()) return;
            auto* handler = SituationHandler::GetSingleton();
            handler->ApplyForSituation(RE::PlayerCharacter::GetSingleton());
            handler->EvaluateAllAssignedActors();
        });
    } catch (const std::exception& e) {
        logger::error("SituationHandler: uncaught exception in MenuOpenCloseEvent: {}", e.what());
    } catch (...) {
        logger::error("SituationHandler: unknown exception in MenuOpenCloseEvent");
    }

    return RE::BSEventNotifyControl::kContinue;
}

// --- The player's sleep ends ---
//
// Vanilla beds never put the player into bed, so the bed check can't see them sleep: they wake up in
// their Sleep outfit instead (SituationHandlerPlayer.cpp). Only the player sleeps through this event.
RE::BSEventNotifyControl SituationHandler::ProcessEvent(
    const RE::TESSleepStopEvent* event,
    RE::BSTEventSource<RE::TESSleepStopEvent>*)
{
    try {
        if (!event) return RE::BSEventNotifyControl::kContinue;
        const auto generation = sSituationGeneration.load();
        QueueGameTask([generation]() {
            if (generation != sSituationGeneration.load()) return;
            SituationHandler::GetSingleton()->PlayerWokeUp();
        });
    } catch (const std::exception& e) {
        logger::error("SituationHandler: uncaught exception in TESSleepStopEvent: {}", e.what());
    } catch (...) {
        logger::error("SituationHandler: unknown exception in TESSleepStopEvent");
    }
    return RE::BSEventNotifyControl::kContinue;
}

// --- Weapons in the Sleep and Swimming looks, and Hide Weapons ---
//
// The look hides weapons, shields, quivers and torches while it is on; Hide Weapons hides all but the
// torch outside Adventuring and combat. Shown in combat, whenever the weapons aren't sheathed, and as
// soon as neither applies. A model the game rebuilds is hidden again at the next poll.
void SituationHandler::UpdateSituationWeapons(const std::unordered_set<RE::FormID>& actorIds)
{
    auto& weapons = SituationWeapons::GetSingleton();
    auto& modOverrides = ModOverrides::GetSingleton();
    auto& sceneCompat = SceneCompat::GetSingleton();
    const bool hideWeapons = PreferenceStore::GetSingleton().Get().hideWeapons;
    std::unordered_set<RE::FormID> updated;
    const auto update = [&](RE::Actor* actor, bool lookOn) {
        auto* state = actor->AsActorState();
        const bool inCombat = actor->IsInCombat();
        const bool setting = hideWeapons && Tailor::Situations::HiddenOutsideAdventuring(HidePlace(actor), inCombat);
        const bool hidden = Tailor::Situations::WeaponsHidden(lookOn || setting, inCombat,
            state && !Tailor::Situations::WeaponsPutAway(state->GetWeaponState()));
        weapons.Update(actor, !hidden ? SituationWeapons::Set::None :
            lookOn ? SituationWeapons::Set::WithTorch : SituationWeapons::Set::WithoutTorch);
        updated.insert(actor->GetFormID());
    };
    if (auto* player = RE::PlayerCharacter::GetSingleton(); player && player->Is3DLoaded() && !player->IsDead()) {
        if (!modOverrides.Contains(player->GetFormID()) && sceneCompat.ShouldSuppressAutoDress(player)) {
            updated.insert(player->GetFormID());
        } else {
            update(player, PlayerWeaponsLookOn());
        }
    }
    for (const auto id : actorIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef() || actor->IsDead()) continue;
        if (!modOverrides.Contains(id) && sceneCompat.ShouldSuppressAutoDress(actor)) {
            updated.insert(id);
            continue;
        }
        update(actor, NpcWeaponsLookOn(id));
    }
    for (const auto id : weapons.Actors()) {
        if (updated.contains(id)) continue;
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor || !actor->Is3DLoaded() || actor->IsDead()) continue;
        if (!modOverrides.Contains(id) && sceneCompat.ShouldSuppressAutoDress(actor)) {
            updated.insert(id);
        }
    }
    weapons.ShowAllExcept(updated);
}

OutfitSituation SituationHandler::HidePlace(RE::Actor* actor) const
{
    // Quiet: the poll asks every 250 ms; the evaluators log for changes of dress, not for this.
    const auto situation = actor->IsPlayerRef() ? EvaluateSituation(actor, true, true) : GetCachedSituation(actor->GetFormID());
    // As WigSituationFor, quietly: under Warm, the location beneath it.
    return situation == OutfitSituation::Warm ? EvaluateLocationSituation(actor, true) : situation;
}

// --- Hide Helmets ---
//
// Outside Adventuring and combat the player's and polled NPCs' helmets and hoods come off; the same
// copies go back on for adventuring, a fight, or the setting turned off. Anyone else Tailor took a
// helmet off (their situations since cleared) gets it back once loaded.
void SituationHandler::UpdateSituationHelmets(const std::unordered_set<RE::FormID>& actorIds)
{
    auto& helmets = SituationHelmets::GetSingleton();
    auto& modOverrides = ModOverrides::GetSingleton();
    auto& sceneCompat = SceneCompat::GetSingleton();
    const bool hideHelmets = PreferenceStore::GetSingleton().Get().hideHelmets;
    // The look a helmet comes off and goes back with: the outfit worn now, for the player their own gear as 0.
    const auto look = [this](RE::Actor* actor) {
        return actor->IsPlayerRef() ? Tailor::Player::PlayerWardrobe::GetSingleton().WornOutfitId() :
            GetAppliedOutfitId(actor->GetFormID()).value_or(0);
    };
    std::unordered_set<RE::FormID> updated;
    const auto update = [&](RE::Actor* actor) {
        helmets.Update(actor, hideHelmets && Tailor::Situations::HiddenOutsideAdventuring(HidePlace(actor), actor->IsInCombat()),
            look(actor));
        updated.insert(actor->GetFormID());
    };
    // The player only while Tailor may dress them: loaded, alive and not in beast form.
    if (auto* player = RE::PlayerCharacter::GetSingleton(); Tailor::Player::CanDress(player)) {
        if (!modOverrides.Contains(player->GetFormID()) && sceneCompat.ShouldSuppressAutoDress(player)) {
            updated.insert(player->GetFormID());
        } else {
            update(player);
        }
    }
    for (const auto id : actorIds) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor || !actor->Is3DLoaded() || actor->IsPlayerRef() || actor->IsDead()) continue;
        // Wait for the initial post-load/arrival evaluation before touching helmets, or a loaded HELM entry
        // would be forgotten/flickered while HidePlace defaults to Adventuring and look is still 0.
        if (!_currentSituations.contains(id) ||
            (!modOverrides.Contains(id) && sceneCompat.ShouldSuppressAutoDress(actor))) {
            updated.insert(id);
            continue;
        }
        update(actor);
    }
    for (const auto id : helmets.Actors()) {
        if (updated.contains(id)) continue;
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        // Not found is not gone: a non-persistent reference whose cell unloaded comes back with it, so it is kept.
        if (!actor) continue;
        // Dead: nobody to put a helmet back on, so the ledger lets them go.
        if (actor->IsDead()) {
            helmets.Forget(id);
            continue;
        }
        if (!actor->Is3DLoaded()) continue;
        if (actor->IsPlayerRef() && !Tailor::Player::CanDress(actor)) continue;
        if (!modOverrides.Contains(id) && sceneCompat.ShouldSuppressAutoDress(actor)) continue;
        helmets.Update(actor, false, look(actor));
    }
}

bool SituationHandler::HasSleepLook(RE::FormID actorId) const
{
    return HasSleepOutfit(actorId) ||
        WigAssignments::GetSingleton().GetSituationWig(actorId, OutfitSituation::Sleep).Resolve() != nullptr;
}

bool SituationHandler::HasSleepOutfit(RE::FormID actorId) const
{
    // A mod's Sleep rule with an outfit they can wear makes the look as their own Sleep outfit does.
    if (HasRuleChoice(actorId, OutfitSituation::Sleep)) return true;
    const auto* assignment = OutfitAssignments::GetSingleton().GetAssignment(actorId);
    if (!assignment) return false;
    // A random pool counts when it holds an outfit the actor can wear: checking never rolls a pick.
    if (assignment->GetRandomFlag(OutfitSituation::Sleep)) return !RandomPool(actorId, OutfitSituation::Sleep).empty();
    const int slot = assignment->GetSlot(OutfitSituation::Sleep);
    return slot > 0 && WearableBy(actorId)(slot);
}

std::optional<bool> SituationHandler::OverrideLook(RE::FormID actorId, int wornOutfitId) const
{
    const auto& overrides = ModOverrides::GetSingleton();
    return Tailor::Api::OverrideWeaponsLook(overrides.Get(actorId), overrides.SituationOf(actorId).value_or(0), wornOutfitId);
}

bool SituationHandler::NpcWeaponsLookOn(RE::FormID actorId) const
{
    if (const auto overrideLook = OverrideLook(actorId, GetAppliedOutfitId(actorId).value_or(0))) return *overrideLook;
    if (const auto it = _swimmingOverrides.find(actorId); it != _swimmingOverrides.end() && it->second.appliedId > 0) return true;
    return GetCachedSituation(actorId) == OutfitSituation::Sleep && HasSleepLook(actorId);
}

// --- The faction scan ---
//
// Faction membership has no event: about once a second (every fourth poll), or at once after a faction rule changed,
// the loaded actors are checked against the faction rules. The newly matched are dressed through the situation flow
// (after a rule change, every one matched), and those who left are dressed again by their usual rules, or given their
// own outfit back if Tailor dressed them; each a step after the last (Tailor::Api::NextRuleDelay, 50 ms apart).
void SituationHandler::ScanFactionRules()
{
    const bool requested = _factionScanRequested.exchange(false);
    if (++_factionScanPolls % 4 != 0 && !requested) return;
    // Copied first: the store's lock is never held while the engine is asked.
    const auto rules = SituationRules::GetSingleton().FactionRules();
    if (rules.empty() && _factionMatched.empty()) return;
    std::vector<const RE::TESFaction*> factions;
    for (const auto& rule : rules) {
        const auto* faction = RE::TESForm::LookupByID<RE::TESFaction>(rule.faction);
        if (faction && std::ranges::find(factions, faction) == factions.end()) factions.push_back(faction);
    }
    const auto inRuledFaction = [&factions](RE::Actor* actor) {
        return std::ranges::any_of(factions, [actor](const RE::TESFaction* faction) { return actor->IsInFaction(faction); });
    };
    // Has an assignment, an override or a per-NPC rule: Tailor dresses them whatever the faction rules say.
    const auto managed = [](RE::FormID actorId) {
        return OutfitAssignments::GetSingleton().HasAssignment(actorId) || ModOverrides::GetSingleton().Contains(actorId) ||
            SituationRules::GetSingleton().HasActorRules(actorId);
    };
    auto& outfits = OutfitManager::GetSingleton();

    // A run-time reference (0xFF) the game deleted is dropped below once the game no longer holds it. One whose FormID
    // came back as someone else (another NPC record, Tailor::Api::SameMatchedActor) is a stranger: what Tailor kept for
    // the one matched before is forgotten, and the stranger is neither released nor kept, only matched afresh if a
    // rule's faction holds them.
    std::unordered_set<RE::FormID> strangers;
    for (const auto& [id, record] : _matchedRecords) {
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        const auto* base = actor ? actor->GetActorBase() : nullptr;
        if (actor && !Tailor::Api::SameMatchedActor(id, record, base ? base->GetFormID() : 0)) strangers.insert(id);
    }
    for (const auto id : strangers) {
        logger::info("Situation rules: {:08X} is another actor now; the faction match before it is forgotten", id);
        ClearOutfitOverrides(id);
        _dressRetries.erase(id);
        _randomStates.erase(id);
        _rulePickStates.erase(id);
        // The mark was the deleted actor's: no debt of theirs passes to the stranger.
        SituationRules::GetSingleton().ForgetDressed(id);
    }

    // The loaded actors, from the high process list: only those Tailor can dress (OutfitManager::IsValidTarget: never
    // the player, a child, the dead or a creature), with 3D.
    std::vector<Tailor::Api::LoadedActor> loaded;
    if (auto* processLists = RE::ProcessLists::GetSingleton()) {
        for (const auto& handle : processLists->highActorHandles) {
            const auto ptr = handle.get();
            auto* actor = ptr.get();
            if (!actor || !outfits.IsValidTarget(actor) || !actor->Is3DLoaded()) continue;
            const auto* base = actor->GetActorBase();
            if (!base) continue;
            loaded.push_back({actor->GetFormID(), base->GetFormID(), false, !factions.empty() && inRuledFaction(actor)});
        }
    }
    std::unordered_set<RE::FormID> scanned;
    for (const auto& row : loaded) scanned.insert(row.actor);
    // Someone matched before and not in the list now (unloaded, or in a lower process list though still loaded) stays
    // while they still match: a faction change can't be seen until then, and walking away is no reason to give their
    // own outfit back. They are dressed by the rule already, so their record counts as dressed below.
    std::vector<Tailor::Api::LoadedActor> kept;
    std::unordered_set<RE::FormID> matched;
    for (const auto id : _factionMatched) {
        if (scanned.contains(id) || strangers.contains(id)) continue;
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor || !outfits.IsValidTarget(actor) || factions.empty() || !inRuledFaction(actor)) continue;
        if (const auto* base = actor->GetActorBase()) kept.push_back({id, base->GetFormID(), true, true});
        else matched.insert(id);
    }
    // Actors placed from one NPC record share its default outfit, through which Tailor dresses them: a faction rule
    // dresses one of them (Tailor::Api::SharedBaseSkips). A kept match is one Tailor dresses, so no other actor of
    // their record is matched while they are.
    std::unordered_map<RE::FormID, int> perBase;
    for (const auto& row : loaded) ++perBase[row.base];
    for (const auto& row : kept) ++perBase[row.base];
    for (auto& row : loaded) {
        if (perBase[row.base] > 1) row.managed = managed(row.actor);
    }
    loaded.insert(loaded.end(), kept.begin(), kept.end());
    const auto skips = Tailor::Api::SharedBaseSkips(loaded);
    for (const auto& row : loaded) {
        if (!row.factionMatched) continue;
        if (std::ranges::find(skips, row.actor) != skips.end()) {
            if (_sharedBaseLogged.insert(row.base).second) {
                logger::info("Situation rules: {:08X} shares its NPC record with another loaded actor Tailor dresses; the faction rule skips it",
                    row.actor);
            }
            continue;
        }
        matched.insert(row.actor);
    }

    std::vector<RE::ActorHandle> evaluate;
    for (const auto id : matched) {
        const bool fresh = !_factionMatched.contains(id) || strangers.contains(id);
        if (!fresh && !requested) continue;
        // A faction rule dresses them again: transfer any pending return-to-own-outfit debt into the rules' dressed
        // mark unless they have a regular assignment or are a newly spawned stranger reusing a 0xFF FormID.
        if (fresh && outfits.IsReturningToOwnOutfit(id)) {
            outfits.ForgetReturnToOwnOutfit(id);
            if (!strangers.contains(id) && !OutfitAssignments::GetSingleton().HasAssignment(id)) {
                SituationRules::GetSingleton().MarkDressed(id);
            }
        }
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        // One the poll hasn't seen yet has just loaded: the poll's arrival dresses them once they have settled
        // (Tailor::Situations::kArrivalSettle), since a dress made as an actor loads in can be undone by the engine.
        if (actor && actor->Is3DLoaded() && _observedCombatStates.contains(id)) evaluate.push_back(actor->GetHandle());
    }
    std::vector<RE::FormID> leavers;
    for (const auto id : _factionMatched) {
        if (!matched.contains(id) && !strangers.contains(id)) leavers.push_back(id);
    }
    _factionMatched = std::move(matched);
    // The NPC record of each run-time reference matched, to tell a stranger under the same FormID later.
    _matchedRecords.clear();
    for (const auto id : _factionMatched) {
        if ((id >> 24) != 0xFF) continue;
        const auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (const auto* base = actor ? actor->GetActorBase() : nullptr) _matchedRecords.emplace(id, base->GetFormID());
    }

    // Whether another actor of this NPC record is dressed by Tailor (a kept match included): giving one their own
    // outfit back would undress the other, so they keep the record's.
    const auto recordDressed = [&](RE::FormID actorId, RE::FormID base) {
        return std::ranges::any_of(loaded, [&](const Tailor::Api::LoadedActor& row) {
            return row.base == base && row.actor != actorId && (_factionMatched.contains(row.actor) || managed(row.actor));
        });
    };
    for (const auto id : leavers) {
        // One the game no longer holds is dropped: nothing is left to dress.
        auto* actor = RE::TESForm::LookupByID<RE::Actor>(id);
        if (!actor || actor->IsDead() || actor->IsChild()) {
            if ((!actor && (id >> 24) == 0xFF) || (actor && (actor->IsDead() || actor->IsChild()))) {
                ClearOutfitOverrides(id);
                _dressRetries.erase(id);
                _rulePickStates.erase(id);
                if (!actor || (id >> 24) == 0xFF) {
                    _randomStates.erase(id);
                    SituationRules::GetSingleton().ForgetDressed(id);
                    outfits.ForgetReturnToOwnOutfit(id);
                }
            }
            continue;
        }
        // A per-NPC rule still dresses them: re-evaluated, as the faction rule no longer answers.
        if (SituationRules::GetSingleton().HasActorRules(id)) {
            if (actor->Is3DLoaded()) evaluate.push_back(actor->GetHandle());
            continue;
        }
        if (const auto* base = actor->GetActorBase(); base && recordDressed(id, base->GetFormID())) {
            ClearOutfitOverrides(id);
            continue;
        }
        logger::info("Situation rules: {} no longer matches a faction rule; Tailor lets them go", actor->GetDisplayFullName());
        Tailor::Api::QueueRuleRelease(actor);
    }
    for (const auto handle : evaluate) {
        ScheduleDelayedActorEval(handle, Tailor::Api::NextRuleDelay());
    }
}

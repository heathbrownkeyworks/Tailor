#pragma once

#include "outfit/CraftedPiece.h"

#include <unordered_map>
#include <vector>

// A temporary situation owns a copy of Tailor's mutable outfit contents.
// Native outfit pointers and change flags are restored as captured, including null.
struct OutfitSnapshot
{
    RE::BGSOutfit* defaultOutfit = nullptr;
    RE::BGSOutfit* sleepOutfit = nullptr;
    bool defaultWasActorPair = false;
    bool sleepWasActorPair = false;
    bool defaultHadChange = false;
    bool sleepHadChange = false;
    std::vector<RE::TESForm*> items;
    // The crafted pieces among items, by the armor's runtime FormID.
    std::unordered_map<RE::FormID, Tailor::Outfits::CraftedPiece> crafted;
    int outfitId = 0;
};

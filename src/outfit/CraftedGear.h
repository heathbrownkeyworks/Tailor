#pragma once

// The engine side of a crafted piece: reading what a copy in the pack carries, and building it again on a copy
// made for whoever wears the outfit. Game thread only.

#include "outfit/CraftedPiece.h"

#include <optional>
#include <string>
#include <vector>

namespace Tailor::Outfits
{
    // What this copy carries: its enchantment, a name the player gave it, its tempering. nullopt for a plain copy.
    std::optional<CraftedPiece> ReadCrafted(RE::ExtraDataList* extra);

    // The piece as this game can build it on a copy: effects whose plugin isn't loaded are left out (and the charge
    // with the last of them). Looks forms up only; creates nothing in the engine.
    CraftedPiece Buildable(const CraftedPiece& piece);

    // The player-made armor enchantment with the piece's effects, through the engine's own table (which returns the
    // matching entry when there is one). nullptr when no effect resolves.
    RE::EnchantmentItem* FindOrCreateEnchantment(const CraftedPiece& piece);

    // Gives a copy not worn yet the piece's enchantment, name and tempering. A list that already carries the same
    // enchantment and charge keeps it.
    void ApplyCrafted(RE::ExtraDataList* extra, const CraftedPiece& piece);

    // A fresh list on the game's heap carrying the piece, for AddObjectToContainer. nullptr when no list can be made.
    RE::ExtraDataList* NewCraftedList(const CraftedPiece& piece);

    // One line per effect that resolves, "Fortify Health +40".
    std::vector<std::string> EffectLines(const CraftedPiece& piece);

    // The game's own word for this tempering ("Fine", "Legendary"), in the game's language; "" when untempered.
    std::string QualityWord(float health);
}

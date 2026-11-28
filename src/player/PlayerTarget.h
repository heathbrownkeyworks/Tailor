#pragma once

#include "player/PlayerSituationPolicy.h"

namespace Tailor::Player
{
    // Werewolf, Vampire Lord and modded transformation races: not playable and no FaceGen head (IsBeastRace).
    inline bool InBeastForm(RE::Actor* player)
    {
        auto* race = player ? player->GetRace() : nullptr;
        if (!race) return false;
        const auto& flags = race->data.flags;
        return IsBeastRace(flags.all(RE::RACE_DATA::Flag::kPlayable), flags.all(RE::RACE_DATA::Flag::kFaceGenHead));
    }

    // Tailor dresses the player only while they are loaded, alive and not in beast form.
    inline bool CanDress(RE::Actor* player)
    {
        return player && player->IsPlayerRef() && !player->IsDead() && player->Is3DLoaded() && !InBeastForm(player);
    }
}

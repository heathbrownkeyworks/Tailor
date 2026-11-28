#pragma once

#include "player/PackPolicy.h"

#include <mutex>
#include <string>
#include <string_view>
#include <vector>

namespace Tailor::Player
{
    // The armor in the player's own inventory ("the pack") that may go into an outfit. A piece taken from it leaves
    // the inventory at once and is held as pending: saving the outfit keeps it gone for good, and every other exit
    // gives it back. Game thread only.
    class PlayerPack
    {
    public:
        static PlayerPack& GetSingleton();

        // Every copy that may be taken: named, playable, not a quest item, not a library wig, not one of Tailor's
        // copies and not worn (during a preview: not worn when it began). Same record and data make one row.
        std::vector<PackRow> List() const;

        enum class TakeResult { Taken, Gone };
        // Removes one listed copy of the record carrying the piece's data and holds it. Gone when there is none.
        TakeResult Take(const ArmorItem& piece);
        // Gives one held copy back. False when none is held.
        bool PutBack(const ArmorItem& piece);
        // Gives every held copy back; the number given back.
        int PutBackAll();
        // The outfit was saved with `saved`: what it holds is gone for good, the rest goes back.
        void Commit(const std::vector<ArmorItem>& saved);
        bool MayStore(const ArmorItem& piece, const std::vector<ArmorItem>& existing) const;

        // The co-save's PACK record: the pieces held when the game was saved, which that save's inventory lacks.
        // Save is "" when none is held. Load keeps them; GiveBackLoaded, once the player is reconciled, gives them back.
        std::string Save() const;
        void Load(std::string_view payload);
        void GiveBackLoaded();
        // Before any load and on a new game.
        void Clear();

    private:
        PlayerPack() = default;
        // Adds the copy back to the inventory, into the record it came from. False when the armor is not loaded.
        bool GiveBack(const PendingPiece& piece);

        mutable std::mutex _mutex;
        PendingPieces _pending;
        PendingPieces _loaded;
    };
}

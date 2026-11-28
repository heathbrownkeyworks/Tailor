#pragma once

// The rules for pieces held from the player's pack: what is pending, what may be stored and what goes
// back. Engine-free: ArmorItem and the standard library only.

#include "outfit/ArmorItem.h"
#include "outfit/ArmorItemJson.h"
#include "player/PlayerWardrobeState.h"

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <exception>
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include <nlohmann/json.hpp>

namespace Tailor::Player
{
    struct PendingPiece
    {
        ArmorItem  item;
        PackOrigin origin = PackOrigin::Pack;
        // The copy was also in Hide Helmets' ledger (a helmet it took off sits in Own Gear's note too).
        bool       helmets = false;
    };

    namespace detail
    {
        // The same record carrying the same data.
        inline bool SamePiece(const ArmorItem& a, const ArmorItem& b)
        {
            return a == b && Tailor::Outfits::SameCrafted(a.crafted, b.crafted);
        }
    }

    // The pieces taken out of the pack and not yet saved into an outfit.
    class PendingPieces
    {
    public:
        void Add(PendingPiece piece) { pieces_.push_back(std::move(piece)); }

        // By record and SameCrafted: two copies of one armor with other data are two pieces.
        std::optional<PendingPiece> Remove(const ArmorItem& piece)
        {
            for (auto it = pieces_.begin(); it != pieces_.end(); ++it) {
                if (detail::SamePiece(it->item, piece)) {
                    PendingPiece found = std::move(*it);
                    pieces_.erase(it);
                    return found;
                }
            }
            return std::nullopt;
        }

        // Returns the pieces `saved` does not hold (same record and data); the list is empty after.
        // Each saved entry accounts for one pending piece at most, so a second identical copy goes back.
        std::vector<PendingPiece> Commit(const std::vector<ArmorItem>& saved)
        {
            std::vector<PendingPiece> left;
            std::vector<bool> used(saved.size(), false);
            for (auto& p : pieces_) {
                bool kept = false;
                for (std::size_t i = 0; i < saved.size() && !kept; ++i) {
                    if (!used[i] && detail::SamePiece(p.item, saved[i])) {
                        used[i] = true;
                        kept = true;
                    }
                }
                if (!kept) left.push_back(std::move(p));
            }
            pieces_.clear();
            return left;
        }

        std::vector<PendingPiece> TakeAll()
        {
            std::vector<PendingPiece> all = std::move(pieces_);
            pieces_.clear();
            return all;
        }

        bool Holds(const ArmorItem& piece) const
        {
            return std::ranges::any_of(pieces_, [&](const PendingPiece& p) {
                return detail::SamePiece(p.item, piece);
            });
        }

        std::size_t Size() const { return pieces_.size(); }

        nlohmann::json ToJson() const
        {
            nlohmann::json rows = nlohmann::json::array();
            for (const auto& p : pieces_) {
                rows.push_back({
                    {"item", ItemToJson(p.item)},
                    {"origin", static_cast<unsigned>(p.origin)},
                    {"helmets", p.helmets}
                });
            }
            return rows;
        }

        // A pending piece is already out of the pack, so a row is dropped only when its item cannot be
        // read (not an object, no formId or plugin). An unknown or missing origin reads as Pack, a missing or
        // non-boolean helmets flag as false (a record written before the flag), and a malformed crafted leaves a
        // plain piece. Input that is not a list gives an empty one.
        static PendingPieces FromJson(const nlohmann::json& json)
        {
            PendingPieces result;
            if (!json.is_array()) return result;
            for (const auto& row : json) {
                try {
                    if (!row.is_object()) continue;
                    const auto itemIt = row.find("item");
                    if (itemIt == row.end() || !itemIt->is_object()) continue;
                    PendingPiece piece;
                    try {
                        piece.item = ItemFromJson(*itemIt);
                    } catch (const std::exception&) {
                        // A name that isn't text reads as none; then a crafted that doesn't read leaves the armor plain.
                        auto readable = *itemIt;
                        if (const auto name = readable.find("name"); name != readable.end() && !name->is_string())
                            readable.erase(name);
                        try {
                            piece.item = ItemFromJson(readable);
                        } catch (const std::exception&) {
                            readable.erase("crafted");
                            piece.item = ItemFromJson(readable);
                        }
                    }
                    if (piece.item.formId == 0 || piece.item.plugin.empty()) continue;
                    const auto originIt = row.find("origin");
                    if (originIt != row.end() && originIt->is_number_unsigned() &&
                        originIt->get<std::uint64_t>() <= static_cast<std::uint64_t>(PackOrigin::Helmets))
                        piece.origin = static_cast<PackOrigin>(originIt->get<std::uint64_t>());
                    if (const auto helmetsIt = row.find("helmets"); helmetsIt != row.end() && helmetsIt->is_boolean())
                        piece.helmets = helmetsIt->get<bool>();
                    result.pieces_.push_back(std::move(piece));
                } catch (const std::exception&) {
                    // an unreadable item is skipped
                }
            }
            return result;
        }

    private:
        std::vector<PendingPiece> pieces_;
    };

    struct PackRow
    {
        ArmorItem item;
        int       count = 1;
    };

    // Same record and SameCrafted become one row, in the order each first appears.
    inline std::vector<PackRow> GroupRows(const std::vector<ArmorItem>& copies)
    {
        std::vector<PackRow> rows;
        for (const auto& copy : copies) {
            const auto it = std::ranges::find_if(rows, [&](const PackRow& r) {
                return detail::SamePiece(r.item, copy);
            });
            if (it != rows.end()) ++it->count;
            else rows.push_back({copy, 1});
        }
        return rows;
    }

    // A piece with crafted data may be stored only if it is one the player took out (pending) or one the
    // outfit already holds with that data; a plain piece always may.
    inline bool MayStoreCrafted(const ArmorItem& piece, const PendingPieces& pending, const std::vector<ArmorItem>& existing)
    {
        if (!piece.crafted || piece.crafted->Empty()) return true;
        if (pending.Holds(piece)) return true;
        return std::ranges::any_of(existing, [&](const ArmorItem& e) { return detail::SamePiece(e, piece); });
    }

    // One copy with extra data, as a removal meant for a plain copy found it: which list, and how many copies it holds.
    struct ListedCount
    {
        std::uintptr_t id = 0;
        std::int32_t   count = 0;
    };

    // The engine chooses which copy a removal without a list takes. When `before` lists a copy that `after` no longer
    // has, or holds fewer of, that copy left instead of a plain one: its index in `before`. nullopt when every listed
    // copy is still there with its count, or when the listed copies together did not lose exactly one (the engine may
    // move or merge a list during the removal; then an address alone would name a copy that never left).
    inline std::optional<std::size_t> ListedCopyTaken(const std::vector<ListedCount>& before, const std::vector<ListedCount>& after)
    {
        const auto sum = [](const std::vector<ListedCount>& lists) {
            std::int64_t total = 0;
            for (const auto& l : lists) total += l.count;
            return total;
        };
        if (sum(after) != sum(before) - 1) return std::nullopt;
        for (std::size_t i = 0; i < before.size(); ++i) {
            const auto it = std::ranges::find_if(after, [&](const ListedCount& a) { return a.id == before[i].id; });
            if (it == after.end() || it->count < before[i].count) return i;
        }
        return std::nullopt;
    }

    inline std::string ReturnedMessage(int count)
    {
        if (count <= 0) return {};
        if (count == 1) return "1 piece returned to your pack.";
        return std::to_string(count) + " pieces returned to your pack.";
    }
}

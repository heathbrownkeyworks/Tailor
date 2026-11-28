#pragma once

#include <chrono>

namespace Tailor::Situations
{
    // The poll's first look at an actor since they loaded dresses them only after this settling delay: a dress made
    // as an actor loads in can be undone by the engine's own equipment pass (the 2026-11-06 tester log had nine of
    // nine pieces unworn a second later, while the followers dressed two seconds on were fine).
    inline constexpr std::chrono::milliseconds kArrivalSettle{1000};

    // A dress whose audit found pieces unworn is made again this long after the audit.
    inline constexpr std::chrono::milliseconds kDressRetryDelay{500};

    // How many times in a row a failed automatic dress is made again before the pieces count as unwearable.
    inline constexpr unsigned kDressRetries = 3;

    // What the equipment audit's verdict does to an NPC's dress.
    struct DressAuditVerdict
    {
        bool forget = false;   // the dress didn't take: drop the cached situation, so the actor counts as undressed
        bool retry = false;    // dress them again shortly
        bool giveUp = false;   // the pieces stay unworn: say so, and leave the dress recorded
        unsigned retries = 0;  // the run's count after this audit
    };

    // `complete`: every requested piece was worn a second after the dress. `automatic`: the situation flow made the
    // dress (Tailor's own and a mod's dresses are theirs to judge). `retries`: how many times this actor's dress has
    // been made again in a row.
    // - A complete audit ends the run.
    // - Unworn pieces after an automatic dress are forgotten and the dress made again, kDressRetries times at most.
    // - Past that the pieces count as unwearable (a model the race lacks, say): the dress stays recorded, so the
    //   poll doesn't make it on every tick, and every further failed dress is only said.
    [[nodiscard]] constexpr DressAuditVerdict JudgeDressAudit(bool complete, bool automatic, unsigned retries) noexcept
    {
        if (complete) return {false, false, false, 0};
        if (!automatic) return {false, false, false, retries};
        if (retries >= kDressRetries) return {false, false, true, retries};
        return {true, true, false, retries + 1};
    }
}

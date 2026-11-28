#include "DelayedTask.h"
#include "TimerQueue.h"

namespace Tailor::Delayed {

void AddTask(std::chrono::milliseconds delay, std::function<void()> task)
{
    // Never destroyed: its thread lives as long as the game, as the detached threads it replaces did.
    static auto* const queue = new TimerQueue();
    queue->After(delay, [task = std::move(task)]() mutable {
        SKSE::GetTaskInterface()->AddTask(std::move(task));
    });
}

}  // namespace Tailor::Delayed

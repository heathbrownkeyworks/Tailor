#pragma once

#include <chrono>
#include <functional>

namespace Tailor::Delayed {

// Hands the task to the game through SKSE's task queue once the delay has passed in real time, from the one shared
// timer thread (TimerQueue.h), as the thread each delay used to start did: same delay, same AddTask.
void AddTask(std::chrono::milliseconds delay, std::function<void()> task);

}  // namespace Tailor::Delayed

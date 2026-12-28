#pragma once

#include <chrono>
#include <functional>

namespace Tailor::Delayed {

// Hands the task to the game through SKSE's task queue once the delay has passed in real time, from the one shared
// timer thread (TimerQueue.h), as the thread each delay used to start did: same delay, same AddTask.
void AddTask(std::chrono::milliseconds delay, std::function<void()> task);

// Hands a morph-applying task to the game once the delay has passed.
// On Skyrim VR, dispatches through AddUITask because RaceMenu VR's parallel
// morphing can deadlock when morphs are applied inside SKSE's normal task queue.
void AddMorphTask(std::chrono::milliseconds delay, std::function<void()> task);

// Immediately queues a morph-applying task (AddUITask on VR, AddTask on SE/AE).
// Returns false if the task was empty or could not be queued.
bool QueueMorphTask(std::function<void()> task);

}  // namespace Tailor::Delayed

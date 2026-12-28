#pragma once

// One thread that waits out every delayed job, in place of a thread per delay (2026-11-28). A tester's ETW trace
// counted about 4,000 thread creations in two seconds from the hair colour and retint re-applies, each of which
// had started its own thread only to sleep; every thread created or ended in a modded Skyrim also calls into each
// loaded DLL under the loader lock. A job runs on the queue's thread at its time and should only hand work on
// (SKSE's AddTask), never block. Engine-free, with native tests (TailorTimerQueueTests).

#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <functional>
#include <map>
#include <mutex>
#include <thread>
#include <utility>

namespace Tailor {

class TimerQueue
{
public:
    using Clock = std::chrono::steady_clock;
    using Job = std::function<void()>;

    TimerQueue() = default;
    TimerQueue(const TimerQueue&) = delete;
    TimerQueue& operator=(const TimerQueue&) = delete;

    // Stops the thread and drops the jobs still waiting. The game's queue is never destroyed (DelayedTask.cpp),
    // since joining a thread while the DLL unloads would wait on the loader lock.
    ~TimerQueue()
    {
        {
            std::lock_guard lock(_mutex);
            _stopping = true;
        }
        _wake.notify_all();
        if (_thread.joinable()) _thread.join();
    }

    // Runs the job on the queue's thread once the delay has passed in real time; a delay of zero or less runs it
    // as soon as the thread wakes. Jobs due at the same moment run in the order they were added.
    void After(Clock::duration delay, Job job)
    {
        if (!job) return;
        {
            std::lock_guard lock(_mutex);
            if (_stopping) return;
            if (!_thread.joinable()) _thread = std::thread([this]() { Run(); });
            _jobs.emplace(Key{ Clock::now() + delay, _added++ }, std::move(job));
        }
        _wake.notify_all();
    }

private:
    using Key = std::pair<Clock::time_point, std::uint64_t>;

    void Run()
    {
        std::unique_lock lock(_mutex);
        while (!_stopping) {
            if (_jobs.empty()) {
                _wake.wait(lock);
                continue;
            }
            const auto due = _jobs.begin()->first.first;
            if (Clock::now() < due) {
                _wake.wait_until(lock, due);
                continue;
            }
            auto job = std::move(_jobs.begin()->second);
            _jobs.erase(_jobs.begin());
            lock.unlock();
            if (job) {
                try {
                    job();
                } catch (...) {
                }
                try {
                    job = nullptr;
                } catch (...) {
                }
            }
            lock.lock();
        }
    }

    std::mutex _mutex;
    std::condition_variable _wake;
    std::map<Key, Job> _jobs;
    std::uint64_t _added = 0;
    bool _stopping = false;
    std::thread _thread;
};

}  // namespace Tailor

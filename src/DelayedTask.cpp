#include "DelayedTask.h"
#include "TimerQueue.h"

#include <exception>

namespace Tailor::Delayed {

namespace
{
    TimerQueue& SharedQueue()
    {
        // Never destroyed: its thread lives as long as the game, as the detached threads it replaces did.
        static auto* const queue = new TimerQueue();
        return *queue;
    }

    std::function<void()> WrapTask(std::function<void()> task)
    {
        return [task = std::move(task)]() mutable {
            if (!task) {
                return;
            }
            try {
                task();
            } catch (const std::exception& e) {
                logger::error("DelayedTask: uncaught exception in task: {}", e.what());
            } catch (...) {
                logger::error("DelayedTask: unknown uncaught exception in task");
            }
        };
    }

    bool DispatchMorphTask(std::function<void()> task)
    {
        if (!task) {
            return false;
        }
        auto* taskInterface = SKSE::GetTaskInterface();
        if (!taskInterface) {
            return false;
        }
        try {
            auto wrapped = WrapTask(std::move(task));
            if (REL::Module::IsVR()) {
                taskInterface->AddUITask(std::move(wrapped));
            } else {
                taskInterface->AddTask(std::move(wrapped));
            }
            return true;
        } catch (const std::exception& e) {
            logger::error("DelayedTask: failed to queue morph task: {}", e.what());
            return false;
        } catch (...) {
            logger::error("DelayedTask: unknown error queueing morph task");
            return false;
        }
    }
}

void AddTask(std::chrono::milliseconds delay, std::function<void()> task)
{
    if (!task) {
        return;
    }
    try {
        SharedQueue().After(delay, [task = std::move(task)]() mutable {
            auto* taskInterface = SKSE::GetTaskInterface();
            if (!taskInterface) {
                return;
            }
            try {
                taskInterface->AddTask(WrapTask(std::move(task)));
            } catch (const std::exception& e) {
                logger::error("DelayedTask: failed to queue task: {}", e.what());
            } catch (...) {
                logger::error("DelayedTask: unknown error queueing task");
            }
        });
    } catch (const std::exception& e) {
        logger::error("DelayedTask: failed to schedule task: {}", e.what());
    } catch (...) {
        logger::error("DelayedTask: unknown error scheduling task");
    }
}

void AddMorphTask(std::chrono::milliseconds delay, std::function<void()> task)
{
    if (!task) {
        return;
    }
    try {
        SharedQueue().After(delay, [task = std::move(task)]() mutable {
            DispatchMorphTask(std::move(task));
        });
    } catch (const std::exception& e) {
        logger::error("DelayedTask: failed to schedule morph task: {}", e.what());
    } catch (...) {
        logger::error("DelayedTask: unknown error scheduling morph task");
    }
}

bool QueueMorphTask(std::function<void()> task)
{
    return DispatchMorphTask(std::move(task));
}

}  // namespace Tailor::Delayed

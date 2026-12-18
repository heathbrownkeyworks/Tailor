#pragma once

#include <atomic>
#include <chrono>
#include <cstdint>
#include <mutex>
#include <unordered_map>

class SceneCompat
{
public:
    static SceneCompat& GetSingleton();

    void RequestAPI();
    void ResetForGameLoad();

    bool IsActorInActiveScene(RE::Actor* actor) const;
    // True during an active scene or the short redress window after an OStim scene ends.
    bool ShouldSuppressAutoDress(RE::Actor* actor) const;
    bool CrosshairTargetShouldSuppressAutoDress() const;

    void OnOStimThreadStart(void* threadPtr);
    void OnOStimThreadStop(void* threadPtr);

private:
    SceneCompat() = default;

    void EnsureFormsResolved() const;
    bool IsInOStimCooldown(RE::FormID actorId) const;

    std::atomic_bool _requested{false};
    std::atomic<void*> _ostimThreads{nullptr};
    std::atomic<std::uint32_t> _ostimThreadsVersion{0};

    mutable std::once_flag _formsOnce;
    mutable RE::TESGlobal* _ostimAnimateRedress{nullptr};
    mutable RE::TESFaction* _sexLabAnimatingFaction{nullptr};
    mutable RE::TESFaction* _flowerGirlsAnimatingFaction{nullptr};
    mutable RE::BGSKeyword* _flowerGirlsSceneKeyword{nullptr};

    mutable std::mutex _mutex;
    std::unordered_map<RE::FormID, std::int32_t> _activeOStimActors;
    mutable std::unordered_map<RE::FormID, std::chrono::steady_clock::time_point> _redressCooldownUntil;
};

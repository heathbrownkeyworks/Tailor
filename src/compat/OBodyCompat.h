#pragma once

#include "compat/OBodyAPI.h"

#include <atomic>
#include <chrono>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>

namespace SKSE
{
    class LoadInterface;
}

class OBodyCompat
{
public:
    static OBodyCompat& GetSingleton();

    void DetectInstalled(const SKSE::LoadInterface* loadInterface);
    void RequestAPI();

    void OnOBodyReady();
    void OnOBodyNoLongerReady();
    void OnPreLoadGame();
    void OnPostLoadGame();
    void OnPreNewGame();
    void OnNewGame();
    void OnLoadingMenuOpened();
    void OnLoadingMenuClosed();
    void CaptureTrackedPresets();
    void OnActorPresetEvent(
        RE::Actor* actor,
        std::string_view presetName,
        OBody::API::IPluginInterfaceVersionIndependent* responsibleInterface,
        bool unassigned);

    bool IsInstalled() const { return _installed.load(); }
    bool HasAPI() const { return _api != nullptr; }
    bool IsReady() const { return _apiReady.load(); }

    // Automatic outfit changes must not race OBody's load/initialization path.
    // Returns false while the caller should retain and retry the outfit change.
    // This method never asks OBody to generate or randomly assign a preset.
    bool PrepareActorForAutomaticOutfitChange(RE::Actor* actor);

    // Returns true when OBody is installed and Tailor should suppress the
    // generic NiNodeUpdateEvent fallback.
    bool TryRefreshMorphs(RE::Actor* actor);

    // True once OBody has finished initializing this actor (or is not installed).
    bool IsSafeToApplyMorphs(RE::Actor* actor);

    // Non-zero when IsSafeToApplyMorphs is only waiting for OBody's post-load
    // settle or post-settle unprocessed grace window.
    std::chrono::milliseconds GetMorphRetryDelay(RE::Actor* actor);

private:
    OBodyCompat() = default;

    struct UnprocessedWait
    {
        std::chrono::steady_clock::time_point startedAt{};
        const RE::NiAVObject* loaded3D{nullptr};
    };

    void ClearSessionStateLocked();
    bool ResolveStillLoadingLocked(bool sampledOpen, std::uint64_t sampledEventSeq) const;
    void RefreshPostLoadSettleLocked(std::chrono::steady_clock::time_point now, bool loadingMenuOpen);
    void RebuildReadySnapshotIfStillReady(bool forNewGame = false);
    std::uint64_t ActorEventVersionLocked(RE::FormID actorId) const;
    bool IsUBEBody(RE::Actor* actor);
    bool TryCompleteUnprocessedGrace(
        RE::Actor* actor,
        RE::FormID actorId,
        std::uint64_t generation,
        std::uint64_t actorVersion,
        OBody::API::IPluginInterface* api);

    std::atomic_bool _installed{false};
    std::atomic_bool _apiRequested{false};
    std::atomic_bool _apiReady{false};
    std::atomic_bool _passiveModeLogged{false};
    std::atomic<std::uint64_t> _loadingMenuEventSeq{0};
    std::atomic<std::uint64_t> _loadingMenuCloseSeq{0};

    OBody::API::IPluginInterface* _api = nullptr;

    std::mutex _stateMutex;
    std::uint64_t _sessionGeneration{1};
    bool _loadingMenuEventOpen{false};
    bool _awaitingPostLoadMenuClose{false};
    bool _expectingNewGameLoadingMenu{false};
    bool _newGamePending{false};
    std::uint64_t _preNewGameLoadingCloseSeq{0};
    std::chrono::steady_clock::time_point _newGameLoadingExpectUntil{};
    std::chrono::steady_clock::time_point _readyAt{};
    std::chrono::steady_clock::time_point _legacySessionStart{};
    std::unordered_map<RE::FormID, std::string> _capturedPresets;
    std::unordered_map<RE::FormID, std::uint64_t> _actorEventVersions;
    std::unordered_map<RE::FormID, std::chrono::steady_clock::time_point> _legacyWaitStarted;
    std::unordered_map<RE::FormID, UnprocessedWait> _unprocessedWaitStarted;
    std::unordered_set<RE::FormID> _unprocessedFallbackActors;
    std::unordered_set<RE::FormID> _preparedActors;
    std::unordered_set<RE::FormID> _intentionallyUnassignedActors;
    std::unordered_set<RE::FormID> _waitingLogged;
    std::unordered_set<RE::FormID> _vrRestoreInFlight;
    std::unordered_map<RE::FormID, std::string> _unavailablePresets;

    std::mutex _meshCacheMutex;
    std::unordered_map<std::uint64_t, bool> _skinIsUBE[2];
    std::unordered_map<std::string, bool> _meshIsUBE;
    std::unordered_map<std::string, bool> _triIsUBE;
};

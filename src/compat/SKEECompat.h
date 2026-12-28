#pragma once

#include <atomic>
#include <chrono>
#include <cstddef>
#include <cstdint>
#include <mutex>
#include <unordered_map>

namespace SKEE
{
    class IPluginInterface
    {
    public:
        virtual ~IPluginInterface() = default;
        virtual std::uint32_t GetVersion() = 0;
        virtual void Revert() = 0;
    };

    class IInterfaceMap
    {
    public:
        virtual IPluginInterface* QueryInterface(const char* name) = 0;
        virtual bool AddInterface(const char* name, IPluginInterface* pluginInterface) = 0;
        virtual IPluginInterface* RemoveInterface(const char* name) = 0;
    };

    struct InterfaceExchangeMessage
    {
        static constexpr std::uint32_t kMessage_ExchangeInterface = 0x9E3779B9u;
        IInterfaceMap* interfaceMap{nullptr};
    };

    // Minimal skee64 BodyMorph vtable layout through HasMorphs.
    class IBodyMorphInterface : public IPluginInterface
    {
    public:
        virtual void SetMorph(RE::TESObjectREFR*, const char*, const char*, float) = 0;
        virtual float GetMorph(RE::TESObjectREFR*, const char*, const char*) = 0;
        virtual void ClearMorph(RE::TESObjectREFR*, const char*, const char*) = 0;
        virtual float GetBodyMorphs(RE::TESObjectREFR*, const char*) = 0;
        virtual void ClearBodyMorphNames(RE::TESObjectREFR*, const char*) = 0;
        virtual void VisitMorphs(RE::TESObjectREFR*, void*) = 0;
        virtual void VisitKeys(RE::TESObjectREFR*, const char*, void*) = 0;
        virtual void VisitMorphValues(RE::TESObjectREFR*, void*) = 0;
        virtual void ClearMorphs(RE::TESObjectREFR*) = 0;
        virtual void ApplyVertexDiff(RE::TESObjectREFR*, RE::NiAVObject*, bool = false) = 0;
        virtual void ApplyBodyMorphs(RE::TESObjectREFR* refr, bool deferUpdate = true) = 0;
        virtual void UpdateModelWeight(RE::TESObjectREFR* refr, bool immediate = false) = 0;
        virtual void SetCacheLimit(std::size_t) = 0;
        virtual bool HasMorphs(RE::TESObjectREFR* actor) = 0;
    };
}

class SKEECompat
{
public:
    static SKEECompat& GetSingleton();

    void RequestAPI();
    void ResetForGameLoad();
    bool IsAvailable() const { return _bodyMorph.load(std::memory_order_acquire) != nullptr; }

    // Re-applies stored SKEE morphs to the actor's current armor on the game thread.
    bool ApplyBodyMorphs(RE::Actor* actor) const;
    // Dispatches ApplyBodyMorphs directly on SE/AE, or via AddUITask on VR.
    void ApplyBodyMorphsSafe(RE::ActorHandle handle);
    void QueueApplyBodyMorphs(RE::ActorHandle handle, std::chrono::milliseconds delay);

private:
    SKEECompat() = default;

    void ApplyBodyMorphsOrScheduleRetry(
        const RE::ActorHandle& handle,
        int retriesRemaining,
        int loadingRetriesRemaining,
        bool onlyIfNoPendingToken);
    void QueueApplyBodyMorphsInternal(
        RE::ActorHandle handle,
        std::chrono::milliseconds delay,
        int retriesRemaining,
        int loadingRetriesRemaining,
        bool onlyIfNoPendingToken);

    std::atomic<SKEE::IBodyMorphInterface*> _bodyMorph{nullptr};
    std::atomic_bool _requested{false};
    std::atomic<std::uint64_t> _loadGeneration{1};

    std::mutex _pendingMutex;
    std::uint64_t _nextToken{0};
    std::unordered_map<std::uint32_t, std::uint64_t> _pendingTokens;
};

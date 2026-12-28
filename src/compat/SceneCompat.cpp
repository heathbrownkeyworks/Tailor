#include "compat/SceneCompat.h"
#include "outfit/OutfitManager.h"

#include <Windows.h>

#include <algorithm>
#include <cctype>
#include <exception>
#include <string_view>
#include <vector>

namespace
{
    // Minimal OStim Standalone thread interface ABI declarations.
    namespace OStimABI
    {
        class PluginInterface
        {
        public:
            PluginInterface() = default;
            virtual ~PluginInterface() = default;
            virtual std::uint32_t getVersion() = 0;
        };

        class InterfaceMap
        {
        public:
            virtual PluginInterface* queryInterface(const char* name) = 0;
            virtual bool addInterface(const char* name, PluginInterface* pluginInterface) = 0;
            virtual PluginInterface* removeInterface(const char* name) = 0;
        };

        struct InterfaceExchangeMessage
        {
            static constexpr std::uint32_t kMessageType = 0x004F5354u;
            InterfaceMap* interfaceMap{nullptr};
        };

        class ThreadActor
        {
        public:
            virtual void* getGameActor() = 0;
            virtual void undress() = 0;
            virtual void undressPartial(std::uint32_t slotmask) = 0;
            virtual void removeWeapons() = 0;
            virtual void redress() = 0;
            virtual void redressPartial(std::uint32_t slotmask) = 0;
            virtual void addWeapons() = 0;
        };

        class Thread
        {
        public:
            virtual std::int32_t getThreadID() = 0;
            virtual bool isPlayerThread() = 0;
            virtual std::uint32_t getActorCount() = 0;
            virtual ThreadActor* getActor(std::uint32_t position) = 0;
            virtual void forEachThreadActor(void* visitor) = 0;
            virtual void* getCurrentNode() = 0;
            virtual void* getFurnitureType() = 0;
            virtual void* getFurnitureObject() = 0;
        };

        class ThreadEventListener
        {
        public:
            virtual void listen(Thread* thread) = 0;
        };

        class ThreadInterface : public PluginInterface
        {
        public:
            virtual Thread* getThread(std::int32_t threadID) = 0;
            virtual void registerThreadStartListener(ThreadEventListener* listener) = 0;
            virtual void registerSpeedChangedListener(ThreadEventListener* listener) = 0;
            virtual void registerNodeChangedListener(ThreadEventListener* listener) = 0;
            virtual void registerClimaxListener(void* listener) = 0;
            virtual void registerThreadStopListener(ThreadEventListener* listener) = 0;
            virtual void* createThreadBuilder(std::uint32_t actorCount, void** actors) = 0;
            virtual ThreadActor* getActor(void* gameActor) = 0;
        };
    }

    class OStimStartListener final : public OStimABI::ThreadEventListener
    {
    public:
        void listen(OStimABI::Thread* thread) override
        {
            try {
                SceneCompat::GetSingleton().OnOStimThreadStart(thread);
            } catch (const std::exception& e) {
                logger::error("SceneCompat: uncaught exception in OStim start listener: {}", e.what());
            } catch (...) {
                logger::error("SceneCompat: unknown exception in OStim start listener");
            }
        }
    };

    class OStimStopListener final : public OStimABI::ThreadEventListener
    {
    public:
        void listen(OStimABI::Thread* thread) override
        {
            try {
                SceneCompat::GetSingleton().OnOStimThreadStop(thread);
            } catch (const std::exception& e) {
                logger::error("SceneCompat: uncaught exception in OStim stop listener: {}", e.what());
            } catch (...) {
                logger::error("SceneCompat: unknown exception in OStim stop listener");
            }
        }
    };

    OStimStartListener g_startListener;
    OStimStopListener g_stopListener;

    constexpr auto kStandardRedressCooldown = std::chrono::seconds(2);
    constexpr auto kAnimatedRedressCooldown = std::chrono::seconds(10);

    bool ContainsCaseInsensitive(std::string_view haystack, std::string_view needle)
    {
        if (needle.empty() || haystack.size() < needle.size()) return false;
        auto it = std::search(
            haystack.begin(), haystack.end(),
            needle.begin(), needle.end(),
            [](char a, char b) {
                return std::tolower(static_cast<unsigned char>(a)) ==
                       std::tolower(static_cast<unsigned char>(b));
            });
        return it != haystack.end();
    }

    bool IsModLoaded(RE::TESDataHandler* dataHandler, std::string_view modName)
    {
        const auto* file = dataHandler ? dataHandler->LookupModByName(modName) : nullptr;
        return file && file->compileIndex != 0xFF;
    }

    bool OwnedByMod(const RE::TESForm* form, std::string_view modName)
    {
        if (!form) return false;
        const auto* file = form->GetFile(0);
        if (!file) return false;
        const auto fileName = file->GetFilename();
        return fileName.size() == modName.size() &&
               ContainsCaseInsensitive(fileName, modName);
    }
}

SceneCompat& SceneCompat::GetSingleton()
{
    static SceneCompat singleton;
    return singleton;
}

void SceneCompat::RequestAPI()
{
    if (_requested.exchange(true)) {
        return;
    }

    OStimABI::InterfaceMap* interfaceMap = nullptr;

    // OStim 7.5+ exports requestInterfaceMap directly.
    if (HMODULE ostim = GetModuleHandleA("OStim.dll")) {
        using RequestMapFn = OStimABI::InterfaceMap* (*)();
        auto fn = reinterpret_cast<RequestMapFn>(
            reinterpret_cast<void*>(GetProcAddress(ostim, "requestInterfaceMap")));
        if (fn) {
            interfaceMap = fn();
        }
    }

    // Older OStim 7.x builds expose it through SKSE messaging instead.
    if (!interfaceMap) {
        if (auto* messaging = SKSE::GetMessagingInterface()) {
            OStimABI::InterfaceExchangeMessage msg{};
            messaging->Dispatch(
                OStimABI::InterfaceExchangeMessage::kMessageType,
                &msg,
                sizeof(msg),
                "OStim");
            interfaceMap = msg.interfaceMap;
        }
    }

    if (!interfaceMap) {
        logger::info("SceneCompat: OStim not detected");
        return;
    }

    auto* raw = interfaceMap->queryInterface("Threads");
    if (!raw) {
        logger::warn("SceneCompat: OStim Threads interface unavailable");
        return;
    }

    auto* threads = static_cast<OStimABI::ThreadInterface*>(raw);
    const auto version = threads->getVersion();
    threads->registerThreadStartListener(&g_startListener);
    threads->registerThreadStopListener(&g_stopListener);

    _ostimThreadsVersion.store(version, std::memory_order_release);
    _ostimThreads.store(threads, std::memory_order_release);
    logger::info("SceneCompat: acquired OStim Threads interface (v{})", version);
}

void SceneCompat::ResetForGameLoad()
{
    std::lock_guard lock(_mutex);
    _activeOStimActors.clear();
    _redressCooldownUntil.clear();
}

void SceneCompat::EnsureFormsResolved() const
{
    std::call_once(_formsOnce, [this]() {
        auto* dataHandler = RE::TESDataHandler::GetSingleton();
        if (!dataHandler) return;

        if (IsModLoaded(dataHandler, "OStim.esp")) {
            _ostimAnimateRedress = RE::TESForm::LookupByEditorID<RE::TESGlobal>("OStimAnimateRedress");
        }

        if (IsModLoaded(dataHandler, "SexLab.esm")) {
            _sexLabAnimatingFaction = dataHandler->LookupForm<RE::TESFaction>(0x0000E50F, "SexLab.esm");
            if (!_sexLabAnimatingFaction) {
                _sexLabAnimatingFaction = RE::TESForm::LookupByEditorID<RE::TESFaction>("SexLabAnimatingFaction");
            }
            if (_sexLabAnimatingFaction) {
                logger::info("SceneCompat: resolved SexLab AnimatingFaction ({:08X})",
                    _sexLabAnimatingFaction->GetFormID());
            }
        }

        const char* fgMod = IsModLoaded(dataHandler, "FlowerGirls SE.esm") ? "FlowerGirls SE.esm"
            : IsModLoaded(dataHandler, "FlowerGirls.esm") ? "FlowerGirls.esm"
            : nullptr;
        if (fgMod) {
            _flowerGirlsSceneKeyword = dataHandler->LookupForm<RE::BGSKeyword>(0x004E02D3, fgMod);
            if (_flowerGirlsSceneKeyword) {
                logger::info("SceneCompat: resolved Flower Girls scene keyword ({:08X})",
                    _flowerGirlsSceneKeyword->GetFormID());
            }
            for (auto* faction : dataHandler->GetFormArray<RE::TESFaction>()) {
                if (!faction || !OwnedByMod(faction, fgMod)) continue;
                const char* edid = faction->GetFormEditorID();
                if (edid && ContainsCaseInsensitive(edid, "animating")) {
                    _flowerGirlsAnimatingFaction = faction;
                    break;
                }
            }
            if (!_flowerGirlsAnimatingFaction) {
                _flowerGirlsAnimatingFaction = RE::TESForm::LookupByEditorID<RE::TESFaction>("dxAnimatingFaction");
            }
            if (_flowerGirlsAnimatingFaction) {
                logger::info("SceneCompat: resolved Flower Girls AnimatingFaction ({:08X})",
                    _flowerGirlsAnimatingFaction->GetFormID());
            }
        }
    });
}

void SceneCompat::OnOStimThreadStart(void* threadPtr)
{
    auto* thread = static_cast<OStimABI::Thread*>(threadPtr);
    if (!thread) return;

    const auto threadId = thread->getThreadID();
    const auto count = thread->getActorCount();
    std::vector<RE::FormID> actorIds;
    actorIds.reserve(count);
    for (std::uint32_t i = 0; i < count; ++i) {
        auto* ta = thread->getActor(i);
        if (!ta) continue;
        auto* actor = static_cast<RE::Actor*>(ta->getGameActor());
        if (!actor) continue;
        actorIds.push_back(actor->GetFormID());
    }

    std::lock_guard lock(_mutex);
    for (const auto id : actorIds) {
        _activeOStimActors[id] = threadId;
        _redressCooldownUntil.erase(id);
    }
}

void SceneCompat::OnOStimThreadStop(void* threadPtr)
{
    auto* thread = static_cast<OStimABI::Thread*>(threadPtr);
    if (!thread) return;

    EnsureFormsResolved();
    const bool animatedRedress = _ostimAnimateRedress && _ostimAnimateRedress->value != 0.0f;
    const auto until = std::chrono::steady_clock::now() +
        (animatedRedress ? kAnimatedRedressCooldown : kStandardRedressCooldown);

    const auto threadId = thread->getThreadID();
    const auto count = thread->getActorCount();
    std::vector<RE::FormID> actorIds;
    actorIds.reserve(count);
    for (std::uint32_t i = 0; i < count; ++i) {
        auto* ta = thread->getActor(i);
        if (!ta) continue;
        auto* actor = static_cast<RE::Actor*>(ta->getGameActor());
        if (!actor) continue;
        actorIds.push_back(actor->GetFormID());
    }

    std::lock_guard lock(_mutex);
    for (const auto id : actorIds) {
        auto it = _activeOStimActors.find(id);
        if (it != _activeOStimActors.end() && it->second != threadId) {
            continue;
        }
        if (it != _activeOStimActors.end()) {
            _activeOStimActors.erase(it);
        }
        _redressCooldownUntil[id] = until;
    }

    for (auto it = _activeOStimActors.begin(); it != _activeOStimActors.end(); ) {
        if (it->second == threadId) {
            _redressCooldownUntil[it->first] = until;
            it = _activeOStimActors.erase(it);
        } else {
            ++it;
        }
    }
}

bool SceneCompat::IsInOStimCooldown(RE::FormID actorId) const
{
    std::lock_guard lock(_mutex);
    auto it = _redressCooldownUntil.find(actorId);
    if (it == _redressCooldownUntil.end()) return false;
    if (std::chrono::steady_clock::now() < it->second) return true;
    _redressCooldownUntil.erase(it);
    return false;
}

bool SceneCompat::IsActorInActiveScene(RE::Actor* actor) const
{
    if (!actor) return false;

    if (auto* raw = _ostimThreads.load(std::memory_order_acquire)) {
        auto* threads = static_cast<OStimABI::ThreadInterface*>(raw);
        if (_ostimThreadsVersion.load(std::memory_order_acquire) >= 3) {
            if (threads->getActor(actor) != nullptr) {
                return true;
            }
        } else {
            std::lock_guard lock(_mutex);
            if (_activeOStimActors.contains(actor->GetFormID())) {
                return true;
            }
        }
    }

    EnsureFormsResolved();
    if (_sexLabAnimatingFaction && actor->IsInFaction(_sexLabAnimatingFaction)) {
        return true;
    }
    if (_flowerGirlsSceneKeyword && actor->HasKeyword(_flowerGirlsSceneKeyword)) {
        return true;
    }
    if (_flowerGirlsAnimatingFaction && actor->IsInFaction(_flowerGirlsAnimatingFaction)) {
        return true;
    }

    return false;
}

bool SceneCompat::ShouldSuppressAutoDress(RE::Actor* actor) const
{
    if (!actor) return false;
    if (IsActorInActiveScene(actor)) return true;
    return IsInOStimCooldown(actor->GetFormID());
}

bool SceneCompat::CrosshairTargetShouldSuppressAutoDress() const
{
    auto* pick = RE::CrosshairPickData::GetSingleton();
    if (!pick) return false;
    const std::size_t count = REL::Module::IsVR() ? std::size(pick->target) : 1;
    for (std::size_t i = 0; i < count; ++i) {
        const auto& handle = pick->target[i];
        const auto ref = handle.get();
        if (auto* actor = ref ? ref->As<RE::Actor>() : nullptr) {
            if (!OutfitManager::GetSingleton().IsValidTarget(actor)) {
                continue;
            }
            return ShouldSuppressAutoDress(actor);
        }
    }
    return false;
}

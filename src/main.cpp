#include "pch.h"

#include "Settings.h"
#include "PreferenceStore.h"
#include "TailorAPI.h"
#include "api/ModApi.h"
#include "api/PapyrusApi.h"
#include "compat/OBodyCompat.h"
#include "compat/SKEECompat.h"
#include "compat/SceneCompat.h"
#include "compat/SmoothCamCompat.h"
#include "outfit/OutfitAssignments.h"
#include "outfit/OutfitManager.h"
#include "outfit/OutfitLibrary.h"
#include "outfit/OutfitStore.h"
#include "player/PlayerCoSave.h"
#include "player/PlayerPack.h"
#include "preview/TailorPreviewSession.h"
#include "wig/CustomColorLibrary.h"
#include "wig/WigManager.h"
#include "wig/WigAssignments.h"
#include "wig/WigLibrary.h"
#include "events/CellHandler.h"
#include "events/PowerHandler.h"
#include "events/SituationHandler.h"
#include "ui/TailorUI.h"
#include "ui/magelight/MagelightHost.h"
#include "keyhandler/keyhandler.h"
#include "keyhandler/HotkeyBinding.h"
#include "LodestarAPI/LodestarAPI.h"

#include <cstring>


namespace
{
    std::atomic<std::uint64_t> sGameLoadGeneration{1};
}

static void OnDataLoaded()
{
    auto& settings = Settings::GetSingleton();
    settings.Load();
    PreferenceStore::GetSingleton().Load();

    // Outfit systems
    OutfitManager::GetSingleton().Initialize();
    OutfitStore::GetSingleton().Load();
    OutfitLibrary::GetSingleton().Load();
    // The mod API may change the library from now on.
    Tailor::Api::MarkLibraryLoaded();
    OutfitAssignments::GetSingleton().Load();
    OutfitManager::GetSingleton().CaptureDefaultOutfitsAtDataLoad();

    // Wig systems
    WigManager::GetSingleton().Initialize();
    WigLibrary::GetSingleton().Load();
    WigAssignments::GetSingleton().Load();
    WigAssignments::GetSingleton().LoadSituations();
    WigAssignments::GetSingleton().InferAssignedWigs();
    CustomColorLibrary::GetSingleton().Load();

    CellHandler::Register();
    Tailor::Preview::TailorPreviewSession::GetSingleton().RegisterEvents();
    PowerHandler::Register();
    SituationHandler::GetSingleton()->Initialize();
    SituationHandler::Register();
    TailorUI::GetSingleton().Initialize();

    // Register configurable hotkey via KeyHandler
    KeyHandler::RegisterSink();
    Tailor::Hotkey::Binding::GetSingleton().Bind(settings.GetModifierKey(), settings.GetActivateKey());

    logger::info("Tailor systems initialized");
}

static void OnPostLoadGame(bool loadSucceeded)
{
    const auto generation = sGameLoadGeneration.load();
    auto* tasks = SKSE::GetTaskInterface();
    if (!tasks) return;
    tasks->AddTask([generation, loadSucceeded]() {
        try {
            if (generation != sGameLoadGeneration.load()) return;
            if (!loadSucceeded) {
                auto* ui = RE::UI::GetSingleton();
                if (ui && ui->IsMenuOpen(RE::MainMenu::MENU_NAME)) {
                    return;
                }
            }
            OBodyCompat::GetSingleton().OnPostLoadGame();
            SceneCompat::GetSingleton().ResetForGameLoad();
            WigManager::GetSingleton().SetRecoveryEnabled(true);
            PowerHandler::GrantTailorPower();
            OutfitManager::GetSingleton().ReApplyAllAssignments();  // outfits first
            WigManager::GetSingleton().ReEquipAllAssignments();     // then wigs (order matters)
            if (OutfitManager::GetSingleton().ReconcilePlayerAfterLoad()) {  // then the player
                WigManager::GetSingleton().ReconcilePlayerWig();             // and the player's wig
            }
            Tailor::Player::PlayerPack::GetSingleton().GiveBackLoaded();  // pieces held when this game was saved
            if (!loadSucceeded) {
                Tailor::Player::PlayerPack::GetSingleton().PutBackAll();
            }
            SituationHandler::GetSingleton()->StartSleepMonitoring();
        } catch (const std::exception& e) {
            logger::error("Tailor: uncaught exception in OnPostLoadGame task: {}", e.what());
        } catch (...) {
            logger::error("Tailor: unknown exception in OnPostLoadGame task");
        }
    });
}

static void OnPreLoadGame()
{
    sGameLoadGeneration.fetch_add(1);
    WigManager::GetSingleton().SetRecoveryEnabled(false);
    TailorUI::GetSingleton().CloseForLifecycle(Tailor::Preview::EndReason::PreLoadGame);
    WigManager::GetSingleton().ClearHeadwearForGameLoad();
    OBodyCompat::GetSingleton().OnPreLoadGame();
    SKEECompat::GetSingleton().ResetForGameLoad();
    SceneCompat::GetSingleton().ResetForGameLoad();
    CellHandler::InvalidatePendingOutfitTasks();
    SituationHandler::GetSingleton()->ResetForGameLoad();
    OutfitManager::GetSingleton().PrepareForGameLoad();
}

static void SKSEMessageHandler(SKSE::MessagingInterface::Message* message)
{
    if (!message) return;
    try {
        switch (message->type) {
        case SKSE::MessagingInterface::kPostLoad:
            SmoothCamCompat::GetSingleton().RegisterInterfaceListener();
            break;
        case SKSE::MessagingInterface::kPostPostLoad:
            OBodyCompat::GetSingleton().RequestAPI();
            SKEECompat::GetSingleton().RequestAPI();
            SceneCompat::GetSingleton().RequestAPI();
            SmoothCamCompat::GetSingleton().RequestAPI();
            break;
        case SKSE::MessagingInterface::kDataLoaded:
            // A failure while Tailor loads is logged and never thrown into the game. OnDataLoaded's body is left as it is:
            // its order is pinned, and LifecycleRegressionTests slices it at four spaces.
            try {
                OnDataLoaded();
            } catch (const std::exception& e) {
                logger::critical("Tailor: loading stopped early, so Tailor is only partly loaded this session: {}", e.what());
            } catch (...) {
                logger::critical("Tailor: loading stopped early on an unknown error, so Tailor is only partly loaded this session");
            }
            break;
        case SKSE::MessagingInterface::kPreLoadGame:
            OnPreLoadGame();
            break;
        case SKSE::MessagingInterface::kPostLoadGame:
            OnPostLoadGame(message->data != nullptr);
            break;
        case SKSE::MessagingInterface::kNewGame: {
            const auto generation = sGameLoadGeneration.fetch_add(1) + 1;
            WigManager::GetSingleton().SetRecoveryEnabled(false);
            TailorUI::GetSingleton().CloseForLifecycle(Tailor::Preview::EndReason::NewGame);
            WigManager::GetSingleton().ClearHeadwearForGameLoad();
            OBodyCompat::GetSingleton().OnPreNewGame();
            SKEECompat::GetSingleton().ResetForGameLoad();
            SceneCompat::GetSingleton().ResetForGameLoad();
            CellHandler::InvalidatePendingOutfitTasks();
            SituationHandler::GetSingleton()->ResetForGameLoad();
            OutfitManager::GetSingleton().PrepareForGameLoad();
            // Run after this message dispatch so OBody can finish its own new-game
            // transition first. OBody may remain ready and emit no new callback.
            if (auto* tasks = SKSE::GetTaskInterface()) {
                tasks->AddTask([generation]() {
                    try {
                        if (generation != sGameLoadGeneration.load()) return;
                        SceneCompat::GetSingleton().ResetForGameLoad();
                        WigManager::GetSingleton().SetRecoveryEnabled(true);
                        OBodyCompat::GetSingleton().OnNewGame();
                        PowerHandler::GrantTailorPower();
                        OutfitManager::GetSingleton().ReApplyAllAssignments();
                        WigManager::GetSingleton().ReEquipAllAssignments();
                        if (OutfitManager::GetSingleton().ReconcilePlayerAfterLoad()) {
                            WigManager::GetSingleton().ReconcilePlayerWig();
                        }
                        SituationHandler::GetSingleton()->StartSleepMonitoring();
                    } catch (const std::exception& e) {
                        logger::error("Tailor: uncaught exception in kNewGame task: {}", e.what());
                    } catch (...) {
                        logger::error("Tailor: unknown exception in kNewGame task");
                    }
                });
            }
            break;
        }
        }
    } catch (const std::exception& e) {
        logger::error("Tailor: uncaught exception in SKSEMessageHandler (type={}): {}", message->type, e.what());
    } catch (...) {
        logger::error("Tailor: unknown exception in SKSEMessageHandler (type={})", message->type);
    }
}

static void OnLodestarMessage(SKSE::MessagingInterface::Message* a_message)
{
    if (!a_message) return;
    if (a_message->type == LodestarAPI::kThemeMessage &&
        a_message->data &&
        a_message->dataLen >= sizeof(LodestarAPI::ThemeMessage)) {
        const auto& msg = *static_cast<const LodestarAPI::ThemeMessage*>(a_message->data);
        if (msg.version < 1) return;
        std::string theme(msg.theme, strnlen(msg.theme, sizeof(msg.theme)));
        TailorUI::GetSingleton().OnLodestarThemeMessage(theme, msg.scale);
    }
}

extern "C" DLLEXPORT bool SKSEAPI SKSEPlugin_Load(const SKSE::LoadInterface* a_skse)
{
    REL::Module::reset();

    auto* g_messaging = reinterpret_cast<SKSE::MessagingInterface*>(
        a_skse->QueryInterface(SKSE::LoadInterface::kMessaging)
    );

    if (!g_messaging) {
        logger::critical("Failed to load messaging interface! Plugin will not load.");
        return false;
    }

    logger::info("{} v{}"sv, Plugin::NAME, Plugin::VERSION.string());

    SKSE::Init(a_skse);
    Tailor::Player::RegisterCoSave();
    Tailor::Api::RegisterPapyrus();
    // One allocation for both 5-byte call hooks (SmoothCam camera requests, input
    // dispatch). A second AllocTrampoline could release the first hook's stub.
    SKSE::AllocTrampoline(28);
    Tailor::Preview::TailorPreviewSession::InstallHooks();
    OBodyCompat::GetSingleton().DetectInstalled(a_skse);
    SmoothCamCompat::GetSingleton().DetectInstalled(a_skse);

    g_messaging->RegisterListener("SKSE", SKSEMessageHandler);
    g_messaging->RegisterListener(LodestarAPI::kPluginName, OnLodestarMessage);

    return true;
}

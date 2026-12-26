#pragma once

#include <nlohmann/json.hpp>

#include <atomic>
#include <cstdint>
#include <string>
#include <string_view>

namespace MAGELIGHT_API
{
    struct EventData;
    struct MagelightApi4;
}

namespace Tailor::Magelight
{
    // Tailor's page (Data/Magelight/Tailor/index.html), hosted by Magelight UI as one fullscreen Panel view that holds
    // an unpaused UI mode while Tailor is open. Initialize, the open and close requests and Publish run on the game
    // thread; Magelight's events arrive there too. JS listeners arrive on the render thread and are posted back.
    class MagelightHost final
    {
    public:
        static MagelightHost& GetSingleton();
        // kDataLoaded, once TailorUI's actions exist: the mod, the view, the 75 listeners.
        void Initialize();
        // A host Tailor can use: Magelight 1.6.0 or newer, the page found, the view alive, the overlay not dead.
        [[nodiscard]] bool HasHost() const;
        [[nodiscard]] bool CanOpen() const;
        bool RequestOpen();
        void RequestClose();
        // The wheel step for the view: three stage rows a notch at the stage's zoom (HostPolicy.h, WheelStep). Set on
        // every open and whenever the interface scale changes; a step the view already has is not set again.
        void ApplyScrollStep();
        void InvokeTheme(std::string_view themeId, bool fromLodestar, float lodestarScale);
        void ApplyCursorTint(std::string_view themeId);
        // Our view holds UI mode and the game window is in the foreground.
        [[nodiscard]] bool HasFocus() const;
        // Why HasFocus() is false, for the log: no UI mode on our view yet, the game paused by a menu (named), or the
        // game window out of the foreground. Empty while it holds focus.
        [[nodiscard]] std::string FocusProblem() const;
        void Publish(std::string topic, nlohmann::json value);

    private:
        MagelightHost() = default;
        // Why CanOpen() is false, for the log.
        [[nodiscard]] std::string OpenProblem() const;
        static void OnListener(std::uint64_t view, const char* argument, void* user);
        static void RunCommand(void* user);
        static void OnHostEvent(const MAGELIGHT_API::EventData* event, void* user);
        void OnEvent(const MAGELIGHT_API::EventData* event);

        const MAGELIGHT_API::MagelightApi4* _magelight = nullptr;
        std::uint32_t _mod = 0;   // MAGELIGHT_API::ModId
        std::uint64_t _view = 0;  // MAGELIGHT_API::ViewId
        // desired: an open was asked for and not yet closed. uiMode: the host has entered UI mode on our view.
        std::atomic<bool> _desired{false}, _uiMode{false};
        bool _renderDead = false, _pageFailed = false;
        int _scrollStep = 0;   // the wheel step the view holds, in window pixels a notch; 0 until set
        // The open generation last published to the page; a listener captures it for Dispatch.
        std::atomic<std::uint64_t> _generation{0};
        RE::GPtr<RE::GFxMovieView> _hud;
        bool _hudVisible = false;
        mutable void* _window = nullptr;  // the game window, taken once from the renderer
    };
}

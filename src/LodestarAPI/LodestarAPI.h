#pragma once

// Lodestar's public interface for other SKSE plugins. Copy this file into your project: it needs nothing
// but <cstdint>, and no Lodestar or CommonLib header.
//
// Lodestar tells every plugin its theme and UI scale, so a page of yours can look like the rest of its menus.
// Register a listener for Lodestar's messages in your plugin load:
//
//     SKSE::GetMessagingInterface()->RegisterListener("Lodestar", OnLodestar);
//
// and read the message in it:
//
//     void OnLodestar(SKSE::MessagingInterface::Message* a_message)
//     {
//         if (a_message->type == LodestarAPI::kThemeMessage && a_message->dataLen >= sizeof(LodestarAPI::ThemeMessage)) {
//             auto message = *static_cast<const LodestarAPI::ThemeMessage*>(a_message->data);
//             if (message.version < 1) return;
//             // message.theme is the theme's id, message.scale the UI scale
//         }
//     }
//
// The message only grows. A later version adds fields after scale and raises version; the fields here keep their
// offsets and meaning in every version. So accept any message at least as long as the struct you were built with
// and with version 1 or more, and read the fields you know: a plugin built against this header keeps working with
// a newer Lodestar.

#include <cstdint>

namespace LodestarAPI
{
    inline constexpr const char*   kPluginName = "Lodestar";
    inline constexpr std::uint32_t kThemeMessage = 0x4C54484D;  // 'LTHM'
    inline constexpr std::uint32_t kThemeMessageVersion = 1;

    // Sent once when the game's data has loaded (kDataLoaded) and again each time the player changes the theme
    // or the scale. Register before then, in your plugin load. The data lives only for the call: copy it.
    struct ThemeMessage
    {
        std::uint32_t version;  // kThemeMessageVersion when sent; 1 or more, never less
        char          theme[32];  // the theme's id, null-terminated (for example "skyrim")
        float         scale;  // Lodestar's UI scale, 1.0 being the size the themes are drawn at
    };
    static_assert(sizeof(ThemeMessage) == 40);
}

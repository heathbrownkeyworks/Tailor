#pragma once

#include "keyhandler/keyhandler.h"

#include <cstdint>

namespace Tailor::Hotkey
{
    // Owns the KeyHandler registration of the opening chord, so Settings can bind it again to another chord.
    class Binding
    {
    public:
        static Binding& GetSingleton();

        // modifierScan 0 means no modifier. A previous binding is released first.
        void Bind(std::uint32_t modifierScan, std::uint32_t activateScan);

    private:
        KeyHandlerEvent _handle = INVALID_REGISTRATION_HANDLE;
        bool            _useModifier = false;
        std::uint32_t   _modifierVK = 0;
    };
}

#pragma once

#include "preview/VisibilityLedger.h"
#include <array>
#include <unordered_map>
#include <unordered_set>

namespace Tailor::Preview
{
    class PreviewScene
    {
    public:
        ~PreviewScene() noexcept;
        static void InstallHooks();
        static void RecordMainThread() noexcept;
        bool Begin(RE::Actor* actor);
        bool Tick(RE::Actor* actor, const RE::NiPoint3& camera,
            const RE::NiPoint3& approach, const RE::NiPoint3& center,
            float distance, float fov, std::int64_t now, bool appearanceChanged);
        void End() noexcept;
        void ReleaseCullingBypass() noexcept;
        // Begin failed because the game found no backdrop mesh (Tailor/Preview/tailor_brown_plane.nif).
        [[nodiscard]] bool BackdropMissing() const noexcept { return _backdropMissing; }
    private:
        bool Fit(const RE::NiPoint3& camera, const RE::NiPoint3& approach,
            const RE::NiPoint3& center, float distance, float fov);
        void RefreshProtectedAncestors();
        bool Protected(const RE::NiAVObject* node) const;
        void HideBranch(RE::NiAVObject* node);
        void KeepActorVisible(RE::NiAVObject* node);
        void ReleaseDetachedDrawNodes();
        void Sweep(RE::Actor* actor);
        void HideWeapons(RE::Actor* actor);
        void HideWorldFeeders();
        void EngageCullingBypass();

        RE::NiPointer<RE::ShadowSceneNode> _scene;
        RE::NiPointer<RE::NiNode> _stageParent;
        RE::NiPointer<RE::NiNode> _stage;
        RE::NiPointer<RE::NiAVObject> _wall;
        RE::NiPointer<RE::NiAVObject> _actorRoot;
        std::array<RE::NiPointer<RE::NiPointLight>, 2> _lights;
        VisibilityLedger<RE::NiPointer<RE::NiAVObject>> _hidden;
        // The target's weapons, quiver, torch and scabbards, the player's or an NPC's. The
        // world ledger cannot hold them: it never hides anything under the target's root.
        VisibilityLedger<RE::NiPointer<RE::NiAVObject>> _weapons;
        std::unordered_map<RE::NiAVObject*, RE::NiPointer<RE::NiAVObject>> _alwaysDraw;
        std::int64_t _nextSweep{0};
        RE::NiPoint3 _lastCamera{}, _lastApproach{};
        std::uint64_t _worldFeederReculls{0};
        RE::TESObjectCELL* _cell{nullptr}; // identity only, session ends on cell change
        std::unordered_set<const RE::NiAVObject*> _protectedAncestors;
        std::array<RE::Setting*, 3> _cullingSettings{};
        bool _cullingBypassEngaged{false};
        bool _inHideBranch{false};
        bool _logged{false};
        bool _backdropMissing{false};
    };
}

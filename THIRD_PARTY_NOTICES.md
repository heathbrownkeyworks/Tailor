# Third-Party Notices

Tailor is licensed as described in [LICENSING.md](LICENSING.md). The following third-party components retain their own licenses.

- [CommonLibSSE-NG](https://github.com/alandtse/CommonLibSSE-NG) is included as a Git submodule and is licensed under GPL-3.0-or-later with its Modding Exception and GPL-3.0 Linking Exception. Tailor statically links it. The exact revision and complete license texts are recorded by the submodule.
- The optional compatibility headers under `src/compat/` retain the notices and terms supplied in those files or by their upstream projects.

## Interface

- Tailor's interface is the page in `view/`, hosted in game by Magelight UI, which is a separate runtime requirement and is not included. The Magelight UI API header `src/ui/magelight/MagelightUI_API.h` is compiled into `Tailor.dll`. Copyright (c) 2026 Severause. Its MIT license is included in `licenses/MagelightUI-MIT.txt`.
- The control glyphs in `view/js/icons.js` are from Lucide 1.7.0. Copyright (c) 2026 Lucide Icons and Contributors. Its ISC license is included in `licenses/Lucide-ISC.txt`.
- The Sofia Sans Semi Condensed font in `view/fonts/` (weights 500, 600 and 700, WOFF files from fontsource 5.3.0) is used under the SIL Open Font License, included in `licenses/SofiaSansSemiCondensed-OFL.txt`. Copyright 2019 The Sofia Sans Project Authors. The six Cyrillic files have their character map changed to the standard, non-Bulgarian letterforms; the font declares no Reserved Font Name. It is installed under `Magelight/Tailor/fonts`.
- The Lodestar UI kit in `view/lodestar-kit/` (`lodestar-ui.css`, `lodestar-ui.js`, and `icons/corner.png`) provides the shared theme system and controls. Its embedded fonts are licensed under the SIL Open Font License 1.1, included in `licenses/LodestarKit-Fonts-OFL-1.1.txt` (and `view/lodestar-kit/OFL-1.1.txt`).
- zlib (static) decompresses plugin records for `src/outfit/NpcRecordReader.cpp`. Its license is the zlib License, retained in the dependency's `zlib.h`.

## Menu Studio-derived preview-backdrop material

The following Tailor preview assets are adapted from Menu Studio by
maartenharms and contributors:

- `assets/meshes/Tailor/Preview/tailor_background_plane.nif`
- `assets/textures/Tailor/Preview/stage_white.dds`
- `assets/textures/Tailor/Preview/void_d.dds`
- `assets/textures/Tailor/Preview/void_n.dds`

Source: <https://github.com/maartenharms/menu-studio> at commit
`fa70b79e67d1331916d2cec9b41f514d060c9920` (Menu Studio 0.7.2).
Menu Studio is distributed under GPL-3.0.

The plane's four-vertex, two-triangle geometry is original Tailor geometry.
Its opaque, self-emissive lighting material and flat diffuse/normal textures
are adapted from Menu Studio's `voidshell.nif`; the texture paths are renamed
for Tailor. The emissive material uses `#2a2118` as Skyrim/ENB compensation
for Tailor's intended warm-obsidian stage color.
Tailor clones the plane as a camera-facing wall and floor without modifying
shared material state at runtime. No Menu Studio runtime code is included in
the backdrop-loading path.

## Menu Studio-informed live scene isolation

`src/preview/PreviewScene.cpp` adapts the recursive visibility/restore strategy,
world-feeder coverage, exact player skeleton ownership, always-draw flags and
dynamic light setup from Menu Studio by maartenharms and contributors, GPL-3.0,
commit `8b64be319916223f7bc42700a48ec01ce190b9aa` (`src/Declutter.cpp` and
`src/StudioRig.cpp`). Tailor supplies its own lifecycle and guarded free camera;
it does not modify cell records or the portal graph, clone an NPC, or require
Menu Studio at runtime.

`assets/meshes/Tailor/Preview/tailor_brown_plane.nif` is the same plane with
opaque, non-specular self-emission set to Tailor's `#2a2118` theme color.
Its root is a plain `NiNode`; the runtime preserves the plane's
engine-initialized shader property and fade-node link. The current preview
uses a camera-facing wall and has no floor platform.

## SmoothCam public API declarations

`src/compat/SmoothCamAPI.h` contains the minimal V1 ABI declarations needed
to request and release camera ownership from SmoothCam. They are adapted from
SmoothCam's published
<https://github.com/mwilsnd/SkyrimSE-SmoothCam/blob/master/SmoothCam/include/SmoothCamAPI.h>
at commit
`66f3960ec4de2b28af5e863c794a3924e6a2dfdd`. The upstream header explicitly
permits mod authors to copy it into their projects.

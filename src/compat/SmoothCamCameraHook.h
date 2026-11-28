#pragma once

// The hook on Main::Update's call after the engine update, on the game's main thread. Installed at load for the
// preview's frame update (TailorPreviewSession::OnMainUpdate), with or without SmoothCam; SmoothCam's camera
// requests ride on it. Installs once, and every call says whether the hook is in.
[[nodiscard]] bool InstallSmoothCamCameraHook();

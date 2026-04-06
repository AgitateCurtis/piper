// Preload script for Electron companion app.
// Currently unused as this is a tray-only app with no renderer windows.
// Reserved for future use if a settings window or mini-dashboard is added.

import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("piper", {
  version: "0.1.0",
});

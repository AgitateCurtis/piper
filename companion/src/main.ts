import { app, Tray, Menu, globalShortcut, nativeImage, dialog } from "electron";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { PiperCompanionWs } from "./ws-client.js";
import { AudioCapture } from "./audio/capture.js";
import { AudioPlayback } from "./audio/playback.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── State ───

type TrayState = "idle" | "listening" | "processing" | "speaking" | "disconnected" | "error";

let tray: Tray | null = null;
let currentState: TrayState = "disconnected";
let isCapturing = false;

// ─── Services ───

const wsClient = new PiperCompanionWs("ws://localhost:3100/ws/companion");
const audioCapture = new AudioCapture();
const audioPlayback = new AudioPlayback();

// ─── Tray Icon ───

const trayColors: Record<TrayState, string> = {
  idle: "#3fb950",
  listening: "#d4a72c",
  processing: "#58a6ff",
  speaking: "#3fb950",
  disconnected: "#4a5568",
  error: "#e24848",
};

function createTrayIcon(color: string): nativeImage {
  // Generate a 16x16 colored circle as a data URL
  const size = 16;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}" fill="${color}" />
  </svg>`;
  return nativeImage.createFromBuffer(Buffer.from(svg));
}

function updateTray(state: TrayState): void {
  currentState = state;
  if (tray) {
    tray.setImage(createTrayIcon(trayColors[state]));
    tray.setToolTip(`PIPER — ${state}`);
  }
}

// ─── PTT Toggle ───

function togglePtt(): void {
  if (isCapturing) {
    stopCapture();
  } else {
    startCapture();
  }
}

function startCapture(): void {
  isCapturing = true;
  updateTray("listening");

  wsClient.send({ type: "hotkey", action: "ptt_start" });

  audioCapture.start((chunk: Buffer) => {
    const base64 = chunk.toString("base64");
    wsClient.send({ type: "audio_chunk", data: base64, sampleRate: 16000 });
  });
}

function stopCapture(): void {
  isCapturing = false;
  audioCapture.stop();

  wsClient.send({ type: "hotkey", action: "ptt_stop" });
  updateTray("processing");
}

// ─── WebSocket message handling ───

wsClient.on("message", (msg: Record<string, unknown>) => {
  switch (msg.type) {
    case "play_audio":
      audioPlayback.write(Buffer.from(msg.data as string, "base64"));
      break;

    case "stop_audio":
      audioPlayback.stop();
      break;

    case "set_tray_state":
      updateTray(msg.state as TrayState);
      break;

    case "set_listening":
      if (msg.active && !isCapturing) {
        startCapture();
      } else if (!msg.active && isCapturing) {
        stopCapture();
      }
      break;
  }
});

wsClient.on("connected", () => {
  updateTray("idle");
});

wsClient.on("disconnected", () => {
  updateTray("disconnected");
});

// ─── App lifecycle ───

app.on("ready", () => {
  // Hide dock icon on macOS (tray-only app)
  if (process.platform === "darwin") {
    app.dock?.hide();
  }

  // Create tray
  tray = new Tray(createTrayIcon(trayColors.disconnected));
  tray.setToolTip("PIPER — Connecting...");

  const contextMenu = Menu.buildFromTemplate([
    { label: "PIPER Companion", enabled: false },
    { type: "separator" },
    {
      label: "Push to Talk (Ctrl+Shift+J)",
      click: togglePtt,
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => app.quit(),
    },
  ]);
  tray.setContextMenu(contextMenu);

  // Register global hotkey — toggle mode
  const registered = globalShortcut.register("Ctrl+Shift+J", togglePtt);
  if (!registered) {
    console.error("Failed to register global hotkey Ctrl+Shift+J");
    dialog.showErrorBox(
      "PIPER Companion",
      "Could not register the global hotkey Ctrl+Shift+J. It may be in use by another application."
    );
  } else {
    console.log("✓ Global hotkey Ctrl+Shift+J registered");
  }

  // Connect to server
  wsClient.connect();

  console.log("✓ PIPER Companion ready");
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  audioCapture.stop();
  audioPlayback.stop();
  wsClient.disconnect();
});

// Prevent app from quitting when all windows are closed (tray-only)
app.on("window-all-closed", (e: Event) => {
  e.preventDefault();
});

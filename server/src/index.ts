import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { config, validateConfig } from "./config.js";
import { geminiVoice } from "./voice/gemini-voice.js";
import { addEntry, getHistory } from "./state/conversation.js";
import { getNotifications } from "./state/notifications.js";
import type { ClientMessage, ServerMessage, CompanionClientMessage, VoiceState } from "./types.js";

// ─── Express App ───

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    version: "0.1.0",
    voiceEngine: "gemini",
  });
});

app.get("/api/status", (_req, res) => {
  res.json({
    online: true,
    voiceEngine: config.geminiApiKey ? "gemini" : "none",
    dailyCost: 0,
  });
});

// ─── HTTP Server ───

const server = createServer(app);

// ─── WebSocket Servers (noServer mode for path-based routing) ───

const dashboardWss = new WebSocketServer({ noServer: true });
const companionWss = new WebSocketServer({ noServer: true });

// Track connected clients
const dashboardClients = new Set<WebSocket>();
const companionClients = new Set<WebSocket>();

// Current voice state
let currentVoiceState: VoiceState = "idle";

// ─── Route WebSocket upgrades by path ───

server.on("upgrade", (request, socket, head) => {
  const pathname = new URL(request.url || "/", `http://${request.headers.host}`).pathname;

  if (pathname === "/ws") {
    dashboardWss.handleUpgrade(request, socket, head, (ws) => {
      dashboardWss.emit("connection", ws, request);
    });
  } else if (pathname === "/ws/companion") {
    companionWss.handleUpgrade(request, socket, head, (ws) => {
      companionWss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

// ─── Broadcast helpers ───

function broadcastToDashboard(msg: ServerMessage): void {
  const data = JSON.stringify(msg);
  for (const client of dashboardClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function broadcastToCompanion(msg: unknown): void {
  const data = JSON.stringify(msg);
  for (const client of companionClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function setVoiceState(state: VoiceState): void {
  currentVoiceState = state;
  broadcastToDashboard({ type: "voice_state", state });
  broadcastToCompanion({ type: "set_tray_state", state });
}

// ─── Dashboard WebSocket handler ───

dashboardWss.on("connection", (ws) => {
  console.log("Dashboard client connected");
  dashboardClients.add(ws);

  // Send current state
  ws.send(JSON.stringify({ type: "voice_state", state: currentVoiceState } satisfies ServerMessage));

  // Send conversation history
  const history = getHistory();
  if (history.length > 0) {
    ws.send(JSON.stringify({ type: "history", entries: history } satisfies ServerMessage));
  }

  // Send mock notifications
  for (const item of getNotifications()) {
    ws.send(JSON.stringify({ type: "notification", item } satisfies ServerMessage));
  }

  ws.on("message", async (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as ClientMessage;

      switch (msg.type) {
        case "text_input": {
          if (!msg.text.trim()) return;

          const now = Date.now();

          // Broadcast user message
          broadcastToDashboard({
            type: "transcript",
            role: "user",
            text: msg.text,
            timestamp: now,
          });

          setVoiceState("processing");

          // Add user entry to history
          addEntry({ role: "user", text: msg.text, timestamp: now });

          try {
            // Get response from Gemini
            const responseText = await geminiVoice.sendText(msg.text, getHistory());
            const responseTime = Date.now();

            // Add assistant entry to history
            addEntry({ role: "assistant", text: responseText, timestamp: responseTime });

            // Broadcast assistant response
            broadcastToDashboard({
              type: "transcript",
              role: "assistant",
              text: responseText,
              timestamp: responseTime,
            });
          } catch (err) {
            const message = err instanceof Error ? err.message : "Something went wrong";
            broadcastToDashboard({ type: "error", message });
          }

          setVoiceState("idle");
          break;
        }

        case "start_listening":
        case "audio_chunk":
        case "stop_listening":
          // Audio handling — implemented in Step 4
          break;
      }
    } catch (err) {
      console.error("Failed to parse dashboard message:", err);
    }
  });

  ws.on("close", () => {
    console.log("Dashboard client disconnected");
    dashboardClients.delete(ws);
  });

  ws.on("error", (err) => {
    console.error("Dashboard WebSocket error:", err);
    dashboardClients.delete(ws);
  });
});

// ─── Companion WebSocket handler ───

companionWss.on("connection", (ws) => {
  console.log("Companion client connected");
  companionClients.add(ws);

  ws.send(JSON.stringify({ type: "set_tray_state", state: currentVoiceState }));

  ws.on("message", async (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as CompanionClientMessage;

      switch (msg.type) {
        case "hotkey":
        case "audio_chunk":
        case "audio_complete":
        case "wake_word_detected":
          // Companion handling — implemented in Steps 5-6
          break;
      }
    } catch (err) {
      console.error("Failed to parse companion message:", err);
    }
  });

  ws.on("close", () => {
    console.log("Companion client disconnected");
    companionClients.delete(ws);
  });

  ws.on("error", (err) => {
    console.error("Companion WebSocket error:", err);
    companionClients.delete(ws);
  });
});

// ─── Heartbeat (30s ping/pong) ───

const heartbeat = setInterval(() => {
  for (const ws of [...dashboardClients, ...companionClients]) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  }
}, 30_000);

// ─── Startup ───

async function start(): Promise<void> {
  validateConfig();
  await geminiVoice.initialize();

  server.listen(config.port, () => {
    console.log(`
╔═══════════════════════════════════════════╗
║  PIPER v0.1.0                             ║
║  Probably Intelligent, Perhaps Even       ║
║  Reliable                                 ║
║                                           ║
║  Server:     http://localhost:${config.port}       ║
║  Dashboard:  ws://localhost:${config.port}/ws      ║
║  Companion:  ws://localhost:${config.port}/ws/companion ║
║  Voice:      ${config.geminiApiKey ? "Gemini ✓" : "Not configured ✗"}                   ║
╚═══════════════════════════════════════════╝
    `);
  });
}

// ─── Graceful shutdown ───

function shutdown(): void {
  console.log("\nShutting down PIPER...");
  clearInterval(heartbeat);
  geminiVoice.destroy();

  for (const ws of [...dashboardClients, ...companionClients]) {
    ws.close();
  }

  server.close(() => {
    console.log("Goodbye, sir.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start().catch((err) => {
  console.error("Failed to start PIPER:", err);
  process.exit(1);
});

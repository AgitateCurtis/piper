import WebSocket from "ws";
import { EventEmitter } from "events";

export class PiperCompanionWs extends EventEmitter {
  private url: string;
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private shouldReconnect = true;

  constructor(url: string) {
    super();
    this.url = url;
  }

  connect(): void {
    this.shouldReconnect = true;

    try {
      this.ws = new WebSocket(this.url);

      this.ws.on("open", () => {
        console.log("[WS] Connected to PIPER server");
        this.reconnectAttempt = 0;
        this.emit("connected");
      });

      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          this.emit("message", msg);
        } catch {
          console.error("[WS] Failed to parse message");
        }
      });

      this.ws.on("close", () => {
        console.log("[WS] Disconnected");
        this.ws = null;
        this.emit("disconnected");
        this.scheduleReconnect();
      });

      this.ws.on("error", (err) => {
        console.error("[WS] Error:", err.message);
      });
    } catch (err) {
      console.error("[WS] Failed to connect:", err);
      this.scheduleReconnect();
    }
  }

  send(msg: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldReconnect) return;

    const delay = Math.min(1000 * 2 ** this.reconnectAttempt, 30000);
    this.reconnectAttempt++;
    console.log(`[WS] Reconnecting in ${delay}ms...`);
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }
}

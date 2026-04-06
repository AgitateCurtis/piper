import { useEffect, useRef, useState, useCallback } from "react";

export interface TranscriptMessage {
  role: "user" | "assistant";
  text: string;
  timestamp: number;
}

export interface NotificationItem {
  id: string;
  priority: "decision" | "review" | "fyi";
  title: string;
  detail: string;
  actions: string[];
  timestamp: number;
}

type VoiceState = "idle" | "listening" | "processing" | "speaking";

interface UseWebSocketReturn {
  connected: boolean;
  messages: TranscriptMessage[];
  voiceState: VoiceState;
  notifications: NotificationItem[];
  sendTextMessage: (text: string) => void;
  sendRaw: (msg: unknown) => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempt = useRef(0);

  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const connect = useCallback(() => {
    // Build WebSocket URL relative to current page
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[WS] Connected to PIPER");
      setConnected(true);
      reconnectAttempt.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
          case "transcript":
            setMessages((prev) => [
              ...prev,
              { role: msg.role, text: msg.text, timestamp: msg.timestamp },
            ]);
            break;

          case "voice_state":
            setVoiceState(msg.state);
            break;

          case "notification":
            setNotifications((prev) => {
              // Avoid duplicates
              if (prev.some((n) => n.id === msg.item.id)) return prev;
              return [...prev, msg.item];
            });
            break;

          case "history":
            if (Array.isArray(msg.entries)) {
              setMessages(msg.entries);
            }
            break;

          case "error":
            console.error("[PIPER]", msg.message);
            // Show error as a system message
            setMessages((prev) => [
              ...prev,
              {
                role: "assistant",
                text: `⚠ ${msg.message}`,
                timestamp: Date.now(),
              },
            ]);
            break;
        }
      } catch {
        console.error("[WS] Failed to parse message");
      }
    };

    ws.onclose = () => {
      console.log("[WS] Disconnected");
      setConnected(false);
      wsRef.current = null;

      // Exponential backoff reconnect
      const delay = Math.min(1000 * 2 ** reconnectAttempt.current, 30000);
      reconnectAttempt.current++;
      console.log(`[WS] Reconnecting in ${delay}ms...`);
      reconnectTimer.current = setTimeout(connect, delay);
    };

    ws.onerror = (err) => {
      console.error("[WS] Error:", err);
    };
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  const sendRaw = useCallback((msg: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const sendTextMessage = useCallback(
    (text: string) => {
      sendRaw({ type: "text_input", text });
    },
    [sendRaw]
  );

  return { connected, messages, voiceState, notifications, sendTextMessage, sendRaw };
}

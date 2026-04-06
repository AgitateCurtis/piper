// ─── WebSocket Messages: Dashboard (UI ↔ Server) ───

export type ClientMessage =
  | { type: "text_input"; text: string }
  | { type: "start_listening" }
  | { type: "audio_chunk"; data: string }
  | { type: "stop_listening" };

export type ServerMessage =
  | { type: "transcript"; role: "user" | "assistant"; text: string; timestamp: number }
  | { type: "voice_state"; state: VoiceState }
  | { type: "audio_chunk"; data: string }
  | { type: "stop_audio" }
  | { type: "notification"; item: NotificationItem }
  | { type: "status"; online: boolean; dailyCost: number }
  | { type: "history"; entries: ConversationEntry[] }
  | { type: "error"; message: string };

// ─── WebSocket Messages: Companion (Electron ↔ Server) ───

export type CompanionClientMessage =
  | { type: "audio_chunk"; data: string; sampleRate: number }
  | { type: "audio_complete"; data: string; sampleRate: number }
  | { type: "wake_word_detected" }
  | { type: "hotkey"; action: "ptt_start" | "ptt_stop" };

export type CompanionServerMessage =
  | { type: "play_audio"; data: string; format: "pcm" | "mp3" }
  | { type: "stop_audio" }
  | { type: "set_listening"; active: boolean }
  | { type: "set_tray_state"; state: VoiceState };

// ─── Shared Types ───

export type VoiceState = "idle" | "listening" | "processing" | "speaking";

export interface ConversationEntry {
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

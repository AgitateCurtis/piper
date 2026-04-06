import type { ConversationEntry } from "../types.js";

export type VoiceEvent =
  | { type: "transcript"; role: "user" | "assistant"; text: string }
  | { type: "audio_chunk"; data: Buffer }
  | { type: "audio_done" }
  | { type: "state_change"; state: "idle" | "listening" | "processing" | "speaking" }
  | { type: "error"; message: string };

export interface VoiceEngine {
  /** Send a text message and get a text response */
  sendText(text: string, history: ConversationEntry[]): Promise<string>;

  /** Initialize the voice engine */
  initialize(): Promise<void>;

  /** Clean up resources */
  destroy(): void;
}

import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";
import { loadContext } from "../context/manager.js";
import type { ConversationEntry } from "../types.js";
import type { VoiceEngine } from "./voice-interface.js";

let ai: GoogleGenAI | null = null;
let systemInstruction: string = "";

export const geminiVoice: VoiceEngine = {
  async initialize(): Promise<void> {
    if (!config.geminiApiKey) {
      console.warn("⚠ Gemini API key not configured — text responses will be unavailable");
      return;
    }

    ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
    systemInstruction = await loadContext();
    console.log("✓ Gemini voice engine initialized");
  },

  async sendText(text: string, history: ConversationEntry[]): Promise<string> {
    if (!ai) {
      return "I'm not fully operational yet — my API key hasn't been configured. Pop it into the .env file and restart me, sir.";
    }

    try {
      // Build conversation contents from history
      const contents = history.map((entry) => ({
        role: entry.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: entry.text }],
      }));

      // Add the current message
      contents.push({
        role: "user" as const,
        parts: [{ text }],
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
        },
      });

      return response.text ?? "I seem to have lost my train of thought. Could you try that again?";
    } catch (err) {
      console.error("Gemini API error:", err);
      const message = err instanceof Error ? err.message : "Unknown error";
      throw new Error(`Gemini request failed: ${message}`);
    }
  },

  destroy(): void {
    ai = null;
    console.log("✓ Gemini voice engine destroyed");
  },
};

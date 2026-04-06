import "dotenv/config";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const config = {
  port: parseInt(process.env.PORT || "3100", 10),
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  porcupineAccessKey: process.env.PORCUPINE_ACCESS_KEY || "",
  contextDir: resolve(__dirname, "../../context"),
  dbPath: resolve(__dirname, "../../piper.db"),
} as const;

export function validateConfig(): void {
  if (!config.geminiApiKey) {
    console.warn(
      "⚠ GEMINI_API_KEY not set — PIPER will start in text-only mode with limited functionality"
    );
  }
}

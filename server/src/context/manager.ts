import { readdir, readFile } from "fs/promises";
import { join } from "path";
import { config } from "../config.js";

let cachedContext: string | null = null;

export async function loadContext(): Promise<string> {
  if (cachedContext) return cachedContext;

  try {
    const files = await readdir(config.contextDir);
    const mdFiles = files.filter((f) => f.endsWith(".md")).sort();

    if (mdFiles.length === 0) {
      console.warn("⚠ No context files found in", config.contextDir);
      return "You are PIPER, an AI operations assistant. Be helpful, concise, and professional.";
    }

    const sections: string[] = [];

    for (const file of mdFiles) {
      const content = await readFile(join(config.contextDir, file), "utf-8");
      sections.push(`## ${file}\n${content}`);
    }

    cachedContext = sections.join("\n\n");
    console.log(`✓ Loaded ${mdFiles.length} context file(s)`);
    return cachedContext;
  } catch (err) {
    console.error("Failed to load context files:", err);
    return "You are PIPER, an AI operations assistant. Be helpful, concise, and professional.";
  }
}

export function reloadContext(): void {
  cachedContext = null;
}

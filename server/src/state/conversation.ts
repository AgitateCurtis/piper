import type { ConversationEntry } from "../types.js";

const MAX_HISTORY = 20;
const history: ConversationEntry[] = [];

export function addEntry(entry: ConversationEntry): void {
  history.push(entry);
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
}

export function getHistory(): ConversationEntry[] {
  return [...history];
}

export function clearHistory(): void {
  history.length = 0;
}

import { useState, useCallback, type KeyboardEvent } from "react";

interface InputBarProps {
  onSend: (text: string) => void;
  isListening: boolean;
  onMicToggle: () => void;
  disabled: boolean;
}

export function InputBar({ onSend, isListening, onMicToggle, disabled }: InputBarProps) {
  const [text, setText] = useState("");

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }, [text, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <div className="flex items-center gap-3 px-5 py-3 border-t border-border bg-bg-secondary">
      {/* Mic button */}
      <button
        onClick={onMicToggle}
        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
          isListening
            ? "bg-accent-red text-white animate-pulse-ring"
            : "bg-bg-input text-text-secondary hover:text-text-primary hover:bg-bg-panel border border-border-light"
        }`}
        title={isListening ? "Stop listening" : "Start voice input"}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      </button>

      {/* Text input */}
      <div className="flex-1 flex items-center bg-bg-input border border-border-light rounded-lg overflow-hidden focus-within:border-accent-blue/50 transition-colors">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          disabled={disabled}
          className="flex-1 bg-transparent px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          className="px-4 py-2.5 text-sm font-medium text-accent-blue hover:text-accent-blue/80 disabled:text-text-muted disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Send
        </button>
      </div>

      {/* Hotkey hint */}
      <div className="flex-shrink-0 hidden lg:block">
        <span className="text-xs text-text-muted px-2 py-1 rounded border border-border bg-bg-primary font-mono">
          Ctrl+Shift+J
        </span>
      </div>
    </div>
  );
}

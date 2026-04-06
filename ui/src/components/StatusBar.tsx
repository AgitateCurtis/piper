interface StatusBarProps {
  connected: boolean;
  voiceState: string;
}

export function StatusBar({ connected, voiceState }: StatusBarProps) {
  return (
    <footer className="flex items-center justify-between px-5 py-2 border-t border-border bg-bg-secondary text-xs text-text-muted">
      <div className="flex items-center gap-4">
        <span>PIPER v0.1.0</span>
        <span className="text-text-secondary">Phase 0 — Dashboard + Voice Shell</span>
      </div>
      <div className="flex items-center gap-4">
        <span>Voice: {voiceState}</span>
        <span>{connected ? "Connected" : "Reconnecting..."}</span>
      </div>
    </footer>
  );
}

import { useState, useEffect } from "react";

type VoiceState = "idle" | "listening" | "processing" | "speaking";

interface HeaderProps {
  connected: boolean;
  voiceState: VoiceState;
}

const voiceStateConfig: Record<VoiceState, { label: string; color: string; pulse: boolean }> = {
  idle: { label: "Idle", color: "bg-text-secondary", pulse: false },
  listening: { label: "Listening", color: "bg-accent-red", pulse: true },
  processing: { label: "Processing", color: "bg-accent-amber", pulse: true },
  speaking: { label: "Speaking", color: "bg-accent-green", pulse: false },
};

export function Header({ connected, voiceState }: HeaderProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const vs = voiceStateConfig[voiceState];

  return (
    <header className="flex items-center justify-between px-5 py-3 border-b border-border bg-bg-secondary">
      {/* Left: Logo + connection */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center gap-2">
          <div
            className={`w-2.5 h-2.5 rounded-full ${connected ? "bg-accent-green" : "bg-accent-red"}`}
          />
          <span className="font-mono text-lg font-bold tracking-wider text-text-primary">
            PIPER
          </span>
        </div>
        <span className="text-xs text-text-secondary">
          {connected ? "Online" : "Disconnected"}
        </span>
      </div>

      {/* Right: Voice state + time */}
      <div className="flex items-center gap-6">
        {/* Voice state indicator */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className={`w-2 h-2 rounded-full ${vs.color}`} />
            {vs.pulse && (
              <div
                className={`absolute inset-0 w-2 h-2 rounded-full ${vs.color} animate-pulse-ring`}
              />
            )}
          </div>
          <span className="text-xs text-text-secondary">{vs.label}</span>
        </div>

        {/* Clock */}
        <span className="font-mono text-sm text-text-secondary">
          {time.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </span>
      </div>
    </header>
  );
}

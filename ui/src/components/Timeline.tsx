interface TimelineProps {
  voiceState: string;
}

export function Timeline({ voiceState }: TimelineProps) {
  return (
    <div className="px-5 py-2 border-t border-border bg-bg-secondary">
      <div className="flex items-center gap-3">
        <span className="text-xs text-text-muted font-semibold uppercase tracking-wider">
          Timeline
        </span>
        <div className="flex-1 h-2 rounded-full bg-bg-primary overflow-hidden">
          {voiceState === "idle" && (
            <div className="h-full w-full bg-text-muted/30 rounded-full" />
          )}
          {voiceState === "listening" && (
            <div className="h-full w-1/3 bg-accent-red/60 rounded-full animate-pulse" />
          )}
          {voiceState === "processing" && (
            <div className="h-full w-2/3 bg-accent-amber/60 rounded-full animate-pulse" />
          )}
          {voiceState === "speaking" && (
            <div className="h-full w-full bg-accent-green/60 rounded-full" />
          )}
        </div>
        <span className="text-xs text-text-muted">{voiceState}</span>
      </div>
    </div>
  );
}

export function AgentPanel() {
  return (
    <div className="flex flex-col h-full bg-bg-panel rounded-lg border border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary tracking-wide uppercase">
          Agents
        </h2>
      </div>
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-2xl mb-2 opacity-30">&#9881;</div>
          <p className="text-sm text-text-secondary">No agents running</p>
          <p className="text-xs text-text-muted mt-1">Coming in Phase 1+</p>
        </div>
      </div>
    </div>
  );
}

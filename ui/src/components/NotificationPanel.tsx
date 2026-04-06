import type { NotificationItem } from "../hooks/useWebSocket.ts";

interface NotificationPanelProps {
  notifications: NotificationItem[];
}

const priorityConfig: Record<string, { color: string; bg: string; label: string }> = {
  decision: { color: "text-accent-red", bg: "bg-accent-red/10", label: "DECISION NEEDED" },
  review: { color: "text-accent-amber", bg: "bg-accent-amber/10", label: "REVIEW" },
  fyi: { color: "text-accent-green", bg: "bg-accent-green/10", label: "FYI" },
};

export function NotificationPanel({ notifications }: NotificationPanelProps) {
  return (
    <div className="flex flex-col h-full bg-bg-panel rounded-lg border border-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary tracking-wide uppercase">
          Notifications
        </h2>
        <span className="text-xs text-text-secondary">{notifications.length} items</span>
      </div>

      {/* Notification list */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {notifications.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-text-secondary text-sm italic">All clear</p>
          </div>
        ) : (
          notifications.map((item) => {
            const pc = priorityConfig[item.priority] ?? priorityConfig.fyi;

            return (
              <div
                key={item.id}
                className={`${pc.bg} rounded-lg border border-border p-3 transition-colors`}
              >
                {/* Priority badge */}
                <div className="flex items-center gap-2 mb-1.5">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      item.priority === "decision"
                        ? "bg-accent-red"
                        : item.priority === "review"
                          ? "bg-accent-amber"
                          : "bg-accent-green"
                    }`}
                  />
                  <span className={`text-xs font-semibold tracking-wider ${pc.color}`}>
                    {pc.label}
                  </span>
                </div>

                {/* Content */}
                <h3 className="text-sm font-medium text-text-primary mb-0.5">{item.title}</h3>
                <p className="text-xs text-text-secondary mb-2">{item.detail}</p>

                {/* Actions */}
                {item.actions.length > 0 && (
                  <div className="flex gap-2">
                    {item.actions.map((action) => (
                      <button
                        key={action}
                        className="px-3 py-1 text-xs font-medium rounded border border-border-light bg-bg-secondary text-text-primary hover:bg-bg-input transition-colors cursor-pointer"
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

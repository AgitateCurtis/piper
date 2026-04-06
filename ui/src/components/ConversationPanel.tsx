import { useEffect, useRef } from "react";
import type { TranscriptMessage } from "../hooks/useWebSocket.ts";

interface ConversationPanelProps {
  messages: TranscriptMessage[];
  voiceState: string;
}

export function ConversationPanel({ messages, voiceState }: ConversationPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-full bg-bg-panel rounded-lg border border-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary tracking-wide uppercase">
          Conversation
        </h2>
        <span className="text-xs text-text-secondary">{messages.length} messages</span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-text-secondary text-sm italic">
              Say something to get started...
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className="flex gap-3">
              {/* Role indicator */}
              <div className="flex-shrink-0 mt-0.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    msg.role === "user"
                      ? "bg-accent-blue/20 text-accent-blue"
                      : "bg-accent-green/20 text-accent-green"
                  }`}
                >
                  {msg.role === "user" ? "Y" : "P"}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 mb-0.5">
                  <span
                    className={`text-xs font-medium ${
                      msg.role === "user" ? "text-accent-blue" : "text-accent-green"
                    }`}
                  >
                    {msg.role === "user" ? "You" : "Piper"}
                  </span>
                  <span className="text-xs text-text-muted">
                    {new Date(msg.timestamp).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </p>
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {voiceState === "processing" && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-accent-green/20 text-accent-green">
                P
              </div>
            </div>
            <div className="flex items-center gap-1 py-2">
              <div className="w-1.5 h-1.5 rounded-full bg-text-secondary animate-bounce [animation-delay:0ms]" />
              <div className="w-1.5 h-1.5 rounded-full bg-text-secondary animate-bounce [animation-delay:150ms]" />
              <div className="w-1.5 h-1.5 rounded-full bg-text-secondary animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

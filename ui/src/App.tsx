import { useWebSocket } from "./hooks/useWebSocket.ts";
import { useVoice } from "./hooks/useVoice.ts";
import { useAudioPlayback } from "./hooks/useAudioPlayback.ts";
import { useEffect, useCallback } from "react";
import { Header } from "./components/Header.tsx";
import { ConversationPanel } from "./components/ConversationPanel.tsx";
import { NotificationPanel } from "./components/NotificationPanel.tsx";
import { AgentPanel } from "./components/AgentPanel.tsx";
import { ReviewPane } from "./components/ReviewPane.tsx";
import { Timeline } from "./components/Timeline.tsx";
import { StatusBar } from "./components/StatusBar.tsx";
import { InputBar } from "./components/InputBar.tsx";

export function App() {
  const { connected, messages, voiceState, notifications, sendTextMessage, sendRaw } =
    useWebSocket();

  const { isListening, startListening, stopListening } = useVoice(sendRaw);
  const { enqueueAudio, stopPlayback } = useAudioPlayback();

  // Handle audio and stop_audio messages from server
  useEffect(() => {
    // This would be wired into the WebSocket message handler
    // For now, the audio pipeline is ready for Step 4
  }, [enqueueAudio, stopPlayback]);

  const handleMicToggle = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return (
    <div className="flex flex-col h-screen bg-bg-primary">
      {/* Header */}
      <Header connected={connected} voiceState={voiceState} />

      {/* Reconnecting banner */}
      {!connected && (
        <div className="px-5 py-2 bg-accent-amber/10 border-b border-accent-amber/30 text-center">
          <span className="text-xs text-accent-amber">
            Disconnected from PIPER — attempting to reconnect...
          </span>
        </div>
      )}

      {/* Main grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3 p-3 overflow-hidden">
        {/* Left column */}
        <div className="flex flex-col gap-3 overflow-hidden">
          <div className="flex-1 min-h-0">
            <NotificationPanel notifications={notifications} />
          </div>
          <div className="flex-1 min-h-0">
            <AgentPanel />
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-3 overflow-hidden">
          <div className="flex-[2] min-h-0">
            <ConversationPanel messages={messages} voiceState={voiceState} />
          </div>
          <div className="flex-1 min-h-0">
            <ReviewPane />
          </div>
        </div>
      </div>

      {/* Timeline */}
      <Timeline voiceState={voiceState} />

      {/* Input bar */}
      <InputBar
        onSend={sendTextMessage}
        isListening={isListening}
        onMicToggle={handleMicToggle}
        disabled={!connected}
      />

      {/* Status bar */}
      <StatusBar connected={connected} voiceState={voiceState} />
    </div>
  );
}

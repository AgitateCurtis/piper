import { useState, useCallback, useRef } from "react";

interface UseVoiceReturn {
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
}

/**
 * Voice capture hook — browser-based mic capture for testing.
 * Sends PCM audio chunks over WebSocket as base64.
 */
export function useVoice(sendRaw: (msg: unknown) => void): UseVoiceReturn {
  const [isListening, setIsListening] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (e) => {
        const float32 = e.inputBuffer.getChannelData(0);
        const int16 = float32ToInt16(float32);
        const base64 = bufferToBase64(int16.buffer);
        sendRaw({ type: "audio_chunk", data: base64 });
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);

      streamRef.current = stream;
      contextRef.current = audioCtx;
      processorRef.current = processor;

      sendRaw({ type: "start_listening" });
      setIsListening(true);
    } catch (err) {
      console.error("Failed to start mic:", err);
    }
  }, [sendRaw]);

  const stopListening = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (contextRef.current) {
      contextRef.current.close();
      contextRef.current = null;
    }

    sendRaw({ type: "stop_listening" });
    setIsListening(false);
  }, [sendRaw]);

  return { isListening, startListening, stopListening };
}

function float32ToInt16(float32: Float32Array): Int16Array {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

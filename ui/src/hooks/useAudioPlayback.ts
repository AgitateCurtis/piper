import { useRef, useCallback, useEffect } from "react";

/**
 * Audio playback hook — plays PCM audio chunks from Gemini at 24kHz.
 * Supports queue-based playback and immediate stop (interruption).
 */
export function useAudioPlayback() {
  const contextRef = useRef<AudioContext | null>(null);
  const queueRef = useRef<AudioBuffer[]>([]);
  const playingRef = useRef<AudioBufferSourceNode | null>(null);
  const isPlayingRef = useRef(false);

  const getContext = useCallback(() => {
    if (!contextRef.current || contextRef.current.state === "closed") {
      contextRef.current = new AudioContext({ sampleRate: 24000 });
    }
    return contextRef.current;
  }, []);

  const playNext = useCallback(() => {
    if (queueRef.current.length === 0) {
      isPlayingRef.current = false;
      playingRef.current = null;
      return;
    }

    const ctx = getContext();
    const buffer = queueRef.current.shift()!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = playNext;
    source.start();
    playingRef.current = source;
    isPlayingRef.current = true;
  }, [getContext]);

  const enqueueAudio = useCallback(
    (base64Pcm: string) => {
      const ctx = getContext();
      const binary = atob(base64Pcm);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      // Convert Int16 PCM to Float32 for Web Audio
      const int16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768;
      }

      const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
      audioBuffer.copyToChannel(float32, 0);
      queueRef.current.push(audioBuffer);

      if (!isPlayingRef.current) {
        playNext();
      }
    },
    [getContext, playNext]
  );

  const stopPlayback = useCallback(() => {
    queueRef.current = [];
    if (playingRef.current) {
      try {
        playingRef.current.onended = null;
        playingRef.current.stop();
      } catch {
        // Already stopped
      }
      playingRef.current = null;
    }
    isPlayingRef.current = false;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      if (contextRef.current) {
        contextRef.current.close();
      }
    };
  }, [stopPlayback]);

  return { enqueueAudio, stopPlayback };
}

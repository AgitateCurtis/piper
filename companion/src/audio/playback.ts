/**
 * Audio playback using a writable stream approach.
 * Plays raw PCM audio (16-bit, 24kHz, mono) through system speakers.
 *
 * Uses the 'speaker' npm package when available, falls back to a no-op.
 * The speaker package requires native compilation (node-gyp).
 */

let SpeakerClass: typeof import("speaker") | null = null;

// Try to load speaker — it requires native build tools
try {
  SpeakerClass = (await import("speaker")).default;
} catch {
  console.warn("⚠ 'speaker' package not available — audio playback disabled");
  console.warn("  Install: npm install speaker (requires node-gyp build tools)");
}

export class AudioPlayback {
  private speaker: InstanceType<typeof import("speaker")> | null = null;

  /** Start a new playback session. */
  private ensureSpeaker(): void {
    if (this.speaker || !SpeakerClass) return;

    this.speaker = new (SpeakerClass as unknown as new (opts: Record<string, unknown>) => InstanceType<typeof import("speaker")>)({
      channels: 1,
      bitDepth: 16,
      sampleRate: 24000,
    });

    this.speaker.on("error", (err: Error) => {
      console.error("Speaker error:", err);
      this.speaker = null;
    });

    this.speaker.on("close", () => {
      this.speaker = null;
    });
  }

  /** Write a chunk of PCM audio data to the speaker. */
  write(buffer: Buffer): void {
    if (!SpeakerClass) return;

    this.ensureSpeaker();
    if (this.speaker) {
      this.speaker.write(buffer);
    }
  }

  /** Stop playback immediately (for interruption handling). */
  stop(): void {
    if (this.speaker) {
      try {
        this.speaker.end();
      } catch {
        // Already closed
      }
      this.speaker = null;
    }
  }
}

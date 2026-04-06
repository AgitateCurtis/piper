import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Wake word detection using Picovoice Porcupine.
 * Detects "Hey Piper" from a continuous audio stream.
 *
 * Requires:
 * - @picovoice/porcupine-node package
 * - Porcupine access key from console.picovoice.ai
 * - Custom wake word file (hey-piper.ppn) generated from Picovoice Console
 *   Place at: companion/assets/hey-piper.ppn
 */

// The .ppn file path — user must generate this from Picovoice Console
const KEYWORD_PATH = join(__dirname, "../../assets/hey-piper.ppn");

let PorcupineClass: unknown = null;

try {
  const mod = await import("@picovoice/porcupine-node");
  PorcupineClass = mod.Porcupine;
} catch {
  console.warn("⚠ @picovoice/porcupine-node not available — wake word detection disabled");
}

export class WakeWordDetector {
  private porcupine: {
    frameLength: number;
    sampleRate: number;
    process(frame: Int16Array): number;
    release(): void;
  } | null = null;

  private frameBuffer: Int16Array;
  private frameOffset = 0;
  private onDetected: (() => void) | null = null;

  constructor() {
    // Porcupine requires exactly 512 samples per frame at 16kHz
    this.frameBuffer = new Int16Array(512);
  }

  /**
   * Initialize wake word detection.
   * @param accessKey Picovoice access key
   * @param onDetected Callback when "Hey Piper" is detected
   */
  async initialize(accessKey: string, onDetected: () => void): Promise<boolean> {
    if (!PorcupineClass || !accessKey) {
      console.warn("⚠ Wake word detection not available (missing Porcupine or access key)");
      return false;
    }

    this.onDetected = onDetected;

    try {
      // @ts-expect-error - Dynamic import typing
      this.porcupine = new PorcupineClass(
        accessKey,
        [KEYWORD_PATH],
        [0.5] // sensitivity: 0.0 (least sensitive) to 1.0 (most sensitive)
      );

      console.log(`✓ Wake word detector initialized (frame size: ${this.porcupine!.frameLength})`);
      return true;
    } catch (err) {
      console.error("Failed to initialize Porcupine:", err);
      console.warn("  Ensure hey-piper.ppn exists at:", KEYWORD_PATH);
      return false;
    }
  }

  /**
   * Process raw PCM audio data.
   * Accumulates into 512-sample frames and feeds to Porcupine.
   * @param pcmBuffer Raw PCM 16-bit audio buffer
   */
  processAudio(pcmBuffer: Buffer): void {
    if (!this.porcupine) return;

    // Convert Buffer to Int16Array
    const samples = new Int16Array(
      pcmBuffer.buffer,
      pcmBuffer.byteOffset,
      pcmBuffer.byteLength / 2
    );

    // Accumulate into 512-sample frames
    for (let i = 0; i < samples.length; i++) {
      this.frameBuffer[this.frameOffset++] = samples[i];

      if (this.frameOffset === 512) {
        // Process complete frame
        const keywordIndex = this.porcupine.process(this.frameBuffer);
        if (keywordIndex >= 0) {
          console.log("🔔 Wake word detected: Hey Piper");
          this.onDetected?.();
        }
        this.frameOffset = 0;
      }
    }
  }

  /** Release resources. */
  release(): void {
    if (this.porcupine) {
      this.porcupine.release();
      this.porcupine = null;
    }
    this.frameOffset = 0;
  }
}

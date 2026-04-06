import { spawn, type ChildProcess } from "child_process";

/**
 * Audio capture using SoX (rec command) for cross-platform PCM recording.
 * Outputs raw 16-bit signed integer PCM at 16kHz mono.
 *
 * Requires SoX installed and on PATH:
 * - Windows: choco install sox
 * - macOS: brew install sox
 * - Linux: apt install sox
 */
export class AudioCapture {
  private process: ChildProcess | null = null;
  private onChunk: ((chunk: Buffer) => void) | null = null;

  /**
   * Start capturing audio from the default microphone.
   * @param onChunk Called with raw PCM Buffer chunks
   */
  start(onChunk: (chunk: Buffer) => void): void {
    if (this.process) {
      this.stop();
    }

    this.onChunk = onChunk;

    try {
      // Use SoX 'rec' command for recording
      // Output: raw 16-bit signed-integer, 16kHz, mono
      this.process = spawn("rec", [
        "-q",             // quiet
        "-t", "raw",      // raw output format
        "-b", "16",       // 16-bit
        "-e", "signed",   // signed integer
        "-r", "16000",    // 16kHz sample rate
        "-c", "1",        // mono
        "-",              // output to stdout
      ], {
        stdio: ["ignore", "pipe", "ignore"],
      });

      this.process.stdout?.on("data", (chunk: Buffer) => {
        this.onChunk?.(chunk);
      });

      this.process.on("error", (err) => {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") {
          console.error(
            "SoX not found. Install SoX and ensure 'rec' is on your PATH.\n" +
            "  Windows: choco install sox\n" +
            "  macOS: brew install sox\n" +
            "  Linux: apt install sox"
          );
        } else {
          console.error("Audio capture error:", err);
        }
        this.process = null;
      });

      this.process.on("close", () => {
        this.process = null;
      });

      console.log("✓ Audio capture started");
    } catch (err) {
      console.error("Failed to start audio capture:", err);
    }
  }

  /** Stop capturing audio. */
  stop(): void {
    if (this.process) {
      this.process.kill("SIGTERM");
      this.process = null;
      this.onChunk = null;
      console.log("✓ Audio capture stopped");
    }
  }

  /** Check if SoX is available on the system. */
  static async checkAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const proc = spawn("sox", ["--version"], { stdio: "ignore" });
      proc.on("error", () => resolve(false));
      proc.on("close", (code) => resolve(code === 0));
    });
  }
}

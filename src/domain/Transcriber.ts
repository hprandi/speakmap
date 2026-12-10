import type { Language } from "./Language";

export interface Transcriber {
  isSupported(): boolean;
  start(language: Language): void;
  stop(): Promise<string>;
  cancel(): void;
}

export type TranscriptionErrorReason =
  | "unsupported"
  | "microphone-denied"
  | "microphone-unavailable"
  | "network"
  | "unknown";

export class TranscriptionError extends Error {
  readonly reason: TranscriptionErrorReason;

  constructor(reason: TranscriptionErrorReason) {
    super(reason);
    this.name = "TranscriptionError";
    this.reason = reason;
  }
}

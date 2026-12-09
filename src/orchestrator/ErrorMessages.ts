import { InterpretationError, type InterpretationErrorReason } from "../domain/Interpreter";
import { TranscriptionError, type TranscriptionErrorReason } from "../domain/Transcriber";

const TRANSCRIPTION_MESSAGES: Record<TranscriptionErrorReason, string> = {
  unsupported: "This browser cannot transcribe speech. Use Chrome, Edge or Safari.",
  "microphone-denied": "Microphone access is required. Allow it in your browser and try again.",
  "microphone-unavailable": "No microphone was found. Connect one and try again.",
  network: "Speech recognition needs a network connection. Check it and try again.",
  unknown: "Speech recognition failed. Please try again.",
};

const INTERPRETATION_MESSAGES: Record<Exclude<InterpretationErrorReason, "api-error">, string> = {
  refused: "Claude declined to interpret this. Try saying it differently.",
  "truncated-response": "Claude's answer was cut off. Please try again.",
  "malformed-response": "Claude's answer could not be understood. Please try again.",
  "empty-response": "Claude's answer had no operations. Please try again.",
  "invalid-key": "The Anthropic API key is invalid. Check it and try again.",
  "rate-limited": "Too many requests to the Anthropic API. Wait a moment and try again.",
  network: "Could not reach the Anthropic API. Check your connection and try again.",
  aborted: "The interpretation was cancelled.",
  unexpected: "The interpretation failed unexpectedly. Please try again.",
};

const UNEXPECTED_ERROR_MESSAGE = "Something went wrong. Please try again.";

/** Turns any failure of a cycle into the message shown to the user. */
export class ErrorMessages {
  of(error: unknown): string {
    if (error instanceof TranscriptionError) return TRANSCRIPTION_MESSAGES[error.reason];
    if (error instanceof InterpretationError) return interpretationMessage(error);
    return UNEXPECTED_ERROR_MESSAGE;
  }
}

function interpretationMessage({ reason, status }: InterpretationError): string {
  if (reason === "api-error") return `The Anthropic API returned an error (${status ?? "unknown"}). Please try again.`;
  return INTERPRETATION_MESSAGES[reason];
}

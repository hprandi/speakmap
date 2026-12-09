import { InterpretationError, type InterpretationErrorReason } from "../domain/Interpreter";
import type { MapFileProblem } from "../domain/MapFileProblem";
import type { MapProblem } from "../domain/MapProblem";
import type { Rejection } from "../domain/Rejection";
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

  ofRejection(rejection: Rejection): string {
    switch (rejection.code) {
      case "no-operations":
        return "There are no operations to apply.";
      case "undo-not-first":
        return "Undo must come first.";
      case "nothing-to-undo":
        return "There is nothing to undo.";
      default:
        return mapProblemMessage(rejection);
    }
  }

  ofLoadFailure(fileName: string, problem: MapFileProblem): string {
    return `Could not load ${fileName}: ${mapFileProblemMessage(problem)}`;
  }
}

function mapFileProblemMessage(problem: MapFileProblem): string {
  switch (problem.code) {
    case "invalid-json":
      return "The file is not valid JSON.";
    case "not-a-map-file":
      return "The file is not a Speakmap map.";
    case "newer-version":
      return "The file was saved by a newer version of Speakmap.";
    case "wrong-field-types":
      return "The file has fields of the wrong type.";
    case "invalid-history-entry":
      return `History entry ${problem.entry}: ${mapProblemMessage(problem.problem)}`;
    default:
      return mapProblemMessage(problem);
  }
}

function mapProblemMessage(problem: MapProblem): string {
  switch (problem.code) {
    case "missing-node":
      return `Node ${problem.nodeId} does not exist.`;
    case "empty-text":
      return "A node cannot have an empty text.";
    case "node-under-own-descendant":
      return `Node ${problem.nodeId} cannot be under its own descendant.`;
    case "multiple-roots":
      return `Nodes ${problem.nodeIds[0]} and ${problem.nodeIds[1]} are both roots.`;
    case "repeated-label":
      return `Label ${problem.nodeId} is used by more than one node.`;
    case "next-label-not-above":
      return `The next label ${problem.nextId} is not above the highest label ${problem.highest}.`;
  }
}

function interpretationMessage({ reason, status }: InterpretationError): string {
  if (reason === "api-error") return `The Anthropic API returned an error (${status ?? "unknown"}). Please try again.`;
  return INTERPRETATION_MESSAGES[reason];
}

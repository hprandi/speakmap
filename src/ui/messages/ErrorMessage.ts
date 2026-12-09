import type { InterpretationErrorReason } from "../../domain/Interpreter";
import type { MapFileProblem } from "../../domain/MapFileProblem";
import type { MapProblem } from "../../domain/MapProblem";
import type { Rejection } from "../../domain/Rejection";
import type { TranscriptionErrorReason } from "../../domain/Transcriber";
import type { OrchestratorError } from "../../orchestrator/OrchestratorError";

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

export function errorMessage(error: OrchestratorError): string {
  switch (error.code) {
    case "transcription-failed":
      return TRANSCRIPTION_MESSAGES[error.reason];
    case "interpretation-failed":
      return error.reason === "api-error"
        ? `The Anthropic API returned an error (${error.status ?? "unknown"}). Please try again.`
        : INTERPRETATION_MESSAGES[error.reason];
    case "interpretation-returned-error":
      return error.message;
    case "rejected":
      return rejectionMessage(error.rejection);
    case "unexpected":
      return "Something went wrong. Please try again.";
    case "load-failed":
      return `Could not load ${error.fileName}: ${mapFileProblemMessage(error.problem)}`;
    case "load-while-busy":
      return "A map cannot be loaded while an utterance is in progress.";
    case "save-failed":
      return `Could not save the map: ${error.detail}`;
  }
}

function rejectionMessage(rejection: Rejection): string {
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

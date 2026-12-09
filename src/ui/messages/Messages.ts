import type { ApplyFailure } from "../../domain/ApplyFailure";
import type { ImportMapFailure } from "../../domain/ImportMapFailure";
import type { InterpretationErrorReason } from "../../domain/Interpreter";
import type { InvalidMapFailure } from "../../domain/InvalidMapFailure";
import type { TranscriptionErrorReason } from "../../domain/Transcriber";
import type { OrchestratorFailure } from "../../orchestrator/OrchestratorFailure";

export const messages = {
  failure: failureMessage,
  statusPillTone: {
    idle: "Ready",
    listening: "Listening",
    transcribing: "Transcribing",
    mapping: "Mapping",
    error: "",
  },
  statusPillHint: "Hold",
  key: {
    space: "Space",
    escape: "Esc",
  },
  saveButtonLabel: {
    empty: "Save",
    unsaved: "Save",
    saved: "Saved",
  },
  saveButtonName: {
    empty: "Save map",
    unsaved: "Save map, unsaved changes",
    saved: "Save map, all changes saved",
  },
  invalidInvite: "This invite link is invalid.",
} as const;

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

function failureMessage(failure: OrchestratorFailure): string {
  switch (failure.code) {
    case "transcription-failed":
      return TRANSCRIPTION_MESSAGES[failure.reason];
    case "interpretation-failed":
      return failure.reason === "api-error"
        ? `The Anthropic API returned an error (${failure.status ?? "unknown"}). Please try again.`
        : INTERPRETATION_MESSAGES[failure.reason];
    case "interpretation-returned-error":
      return failure.message;
    case "rejected":
      return applyFailureMessage(failure.failure);
    case "unexpected":
      return "Something went wrong. Please try again.";
    case "load-failed":
      return `Could not load ${failure.fileName}: ${importMapFailureMessage(failure.failure)}`;
    case "load-while-busy":
      return "A map cannot be loaded while an utterance is in progress.";
    case "save-failed":
      return `Could not save the map: ${failure.detail}`;
  }
}

function applyFailureMessage(failure: ApplyFailure): string {
  switch (failure.code) {
    case "no-operations":
      return "There are no operations to apply.";
    case "undo-not-first":
      return "Undo must come first.";
    case "nothing-to-undo":
      return "There is nothing to undo.";
    default:
      return invalidMapFailureMessage(failure);
  }
}

function importMapFailureMessage(failure: ImportMapFailure): string {
  switch (failure.code) {
    case "invalid-json":
      return "The file is not valid JSON.";
    case "not-a-map-file":
      return "The file is not a Speakmap map.";
    case "newer-version":
      return "The file was saved by a newer version of Speakmap.";
    case "wrong-field-types":
      return "The file has fields of the wrong type.";
    case "invalid-history-entry":
      return `History entry ${failure.entry}: ${invalidMapFailureMessage(failure.failure)}`;
    default:
      return invalidMapFailureMessage(failure);
  }
}

function invalidMapFailureMessage(failure: InvalidMapFailure): string {
  switch (failure.code) {
    case "missing-node":
      return `Node ${failure.nodeId} does not exist.`;
    case "empty-text":
      return "A node cannot have an empty text.";
    case "node-under-own-descendant":
      return `Node ${failure.nodeId} cannot be under its own descendant.`;
    case "multiple-roots":
      return `Nodes ${failure.nodeIds[0]} and ${failure.nodeIds[1]} are both roots.`;
    case "repeated-label":
      return `Label ${failure.nodeId} is used by more than one node.`;
    case "next-label-not-above":
      return `The next label ${failure.nextId} is not above the highest label ${failure.highest}.`;
  }
}

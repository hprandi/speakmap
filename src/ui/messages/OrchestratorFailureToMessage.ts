import type { TFunction } from "i18next";
import type { ApplyFailure } from "../../domain/ApplyFailure";
import type { ImportMapFailure } from "../../domain/ImportMapFailure";
import type { InterpretationErrorReason } from "../../domain/Interpreter";
import type { InvalidMapFailure } from "../../domain/InvalidMapFailure";
import type { TranscriptionErrorReason } from "../../domain/Transcriber";
import type { OrchestratorFailure } from "../../orchestrator/OrchestratorFailure";

const TRANSCRIPTION_KEYS = {
  unsupported: "failures.transcription.unsupported",
  "microphone-denied": "failures.transcription.microphoneDenied",
  "microphone-unavailable": "failures.transcription.microphoneUnavailable",
  network: "failures.transcription.network",
  unknown: "failures.transcription.unknown",
} as const satisfies Record<TranscriptionErrorReason, string>;

const INTERPRETATION_KEYS = {
  refused: "failures.interpretation.refused",
  "truncated-response": "failures.interpretation.truncatedResponse",
  "malformed-response": "failures.interpretation.malformedResponse",
  "empty-response": "failures.interpretation.emptyResponse",
  "invalid-key": "failures.interpretation.invalidKey",
  "rate-limited": "failures.interpretation.rateLimited",
  network: "failures.interpretation.network",
  aborted: "failures.interpretation.aborted",
  unexpected: "failures.interpretation.unexpected",
} as const satisfies Record<Exclude<InterpretationErrorReason, "api-error">, string>;

export function orchestratorFailureToMessage(failure: OrchestratorFailure, t: TFunction): string {
  switch (failure.code) {
    case "transcription-failed":
      return t(TRANSCRIPTION_KEYS[failure.reason]);
    case "interpretation-failed":
      if (failure.reason !== "api-error") return t(INTERPRETATION_KEYS[failure.reason]);
      return failure.status === undefined
        ? t("failures.interpretation.apiErrorWithoutStatus")
        : t("failures.interpretation.apiError", { status: failure.status });
    case "interpretation-returned-error":
      return failure.message;
    case "rejected":
      return applyFailureToMessage(failure.failure, t);
    case "unexpected":
      return t("failures.unexpected");
    case "load-failed":
      return t("failures.loadFailed", {
        fileName: failure.fileName,
        failure: importMapFailureToMessage(failure.failure, t),
      });
    case "load-while-busy":
      return t("failures.loadWhileBusy");
    case "save-failed":
      return t("failures.saveFailed", { detail: failure.detail });
    case "restore-failed":
      return t("failures.restoreFailed", { failure: importMapFailureToMessage(failure.failure, t) });
    case "store-failed":
      return t("failures.storeFailed");
  }
}

function applyFailureToMessage(failure: ApplyFailure, t: TFunction): string {
  switch (failure.code) {
    case "no-operations":
      return t("failures.apply.noOperations");
    case "undo-not-first":
      return t("failures.apply.undoNotFirst");
    case "nothing-to-undo":
      return t("failures.apply.nothingToUndo");
    default:
      return invalidMapFailureToMessage(failure, t);
  }
}

function importMapFailureToMessage(failure: ImportMapFailure, t: TFunction): string {
  switch (failure.code) {
    case "invalid-json":
      return t("failures.importMap.invalidJson");
    case "not-a-map-file":
      return t("failures.importMap.notAMapFile");
    case "newer-version":
      return t("failures.importMap.newerVersion");
    case "wrong-field-types":
      return t("failures.importMap.wrongFieldTypes");
    case "invalid-history-entry":
      return t("failures.importMap.invalidHistoryEntry", {
        entry: failure.entry,
        failure: invalidMapFailureToMessage(failure.failure, t),
      });
    default:
      return invalidMapFailureToMessage(failure, t);
  }
}

function invalidMapFailureToMessage(failure: InvalidMapFailure, t: TFunction): string {
  switch (failure.code) {
    case "missing-node":
      return t("failures.invalidMap.missingNode", { nodeId: failure.nodeId });
    case "empty-text":
      return t("failures.invalidMap.emptyText");
    case "node-under-own-descendant":
      return t("failures.invalidMap.nodeUnderOwnDescendant", { nodeId: failure.nodeId });
    case "multiple-roots":
      return t("failures.invalidMap.multipleRoots", { first: failure.nodeIds[0], second: failure.nodeIds[1] });
    case "repeated-label":
      return t("failures.invalidMap.repeatedLabel", { nodeId: failure.nodeId });
    case "next-label-not-above":
      return t("failures.invalidMap.nextLabelNotAbove", { nextId: failure.nextId, highest: failure.highest });
  }
}

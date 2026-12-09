import type { InterpretationErrorReason } from "../domain/Interpreter";
import type { MapFileProblem } from "../domain/MapFileProblem";
import type { Rejection } from "../domain/Rejection";
import type { TranscriptionErrorReason } from "../domain/Transcriber";

export type CycleFailure =
  | { readonly code: "transcription-failed"; readonly reason: TranscriptionErrorReason }
  | { readonly code: "interpretation-failed"; readonly reason: InterpretationErrorReason; readonly status?: number }
  | { readonly code: "interpretation-returned-error"; readonly message: string }
  | { readonly code: "rejected"; readonly rejection: Rejection }
  | { readonly code: "unexpected" };

export type MapFileFailure =
  | { readonly code: "load-failed"; readonly fileName: string; readonly problem: MapFileProblem }
  | { readonly code: "load-while-busy" }
  | { readonly code: "save-failed"; readonly detail: string };

export type OrchestratorError = CycleFailure | MapFileFailure;

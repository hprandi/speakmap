import type { InterpretationErrorReason } from "../domain/Interpreter";
import type { ImportMapFailure } from "../domain/ImportMapFailure";
import type { ApplyFailure } from "../domain/ApplyFailure";
import type { TranscriptionErrorReason } from "../domain/Transcriber";

export type CycleFailure =
  | { readonly code: "transcription-failed"; readonly reason: TranscriptionErrorReason }
  | { readonly code: "interpretation-failed"; readonly reason: InterpretationErrorReason; readonly status?: number }
  | { readonly code: "interpretation-returned-error"; readonly message: string }
  | { readonly code: "rejected"; readonly failure: ApplyFailure }
  | { readonly code: "unexpected" };

export type MapFileFailure =
  | { readonly code: "load-failed"; readonly fileName: string; readonly failure: ImportMapFailure }
  | { readonly code: "load-while-busy" }
  | { readonly code: "save-failed"; readonly detail: string }
  | { readonly code: "restore-failed"; readonly failure: ImportMapFailure }
  | { readonly code: "store-failed"; readonly detail: string };

export type OrchestratorFailure = CycleFailure | MapFileFailure;

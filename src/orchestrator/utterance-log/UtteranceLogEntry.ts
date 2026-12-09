import type { Graph } from "../../domain/Graph";
import type { InterpretationResult } from "../../domain/Interpreter";
import type { SpeechLanguage } from "../../domain/SpeechLanguage";
import type { CycleFailure, MapFileFailure } from "../OrchestratorFailure";

export type UtteranceOutcome =
  | "applied"
  | "rejected"
  | "interpretation-error"
  | "transcription-error"
  | "cancelled"
  | "empty";

export type ErrorKind = "transcription" | "interpretation" | "other";

export type UtteranceEntry = {
  readonly kind: "utterance";
  readonly id: string;
  readonly time: string; // ISO 8601, when the cycle ended
  readonly language: SpeechLanguage;
  readonly transcript?: string;
  readonly interpretation?: InterpretationResult;
  readonly outcome: UtteranceOutcome;
  readonly failure?: CycleFailure;
  readonly graphBefore: Graph;
  readonly graphAfter: Graph;
  readonly flaggedErrors: readonly ErrorKind[];
  readonly errorNote: string;
};

export type MapLoadedEntry = {
  readonly kind: "map-loaded";
  readonly id: string;
  readonly time: string;
  readonly fileName: string;
  readonly graph: Graph;
};

export type ErrorEntry = {
  readonly kind: "error";
  readonly id: string;
  readonly time: string;
  readonly failure: MapFileFailure;
};

export type UtteranceLogEntry = UtteranceEntry | MapLoadedEntry | ErrorEntry;

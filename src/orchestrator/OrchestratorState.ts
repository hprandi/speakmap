import type { OrchestratorFailure } from "./OrchestratorFailure";

export type CycleStatus = "idle" | "listening" | "transcribing" | "interpreting";

export type OrchestratorState = {
  readonly status: CycleStatus;
  readonly transcript?: string;
  readonly failure?: OrchestratorFailure;
};

export type OrchestratorListener = (state: OrchestratorState) => void;

import type { OrchestratorError } from "./OrchestratorError";

export type CycleStatus = "idle" | "listening" | "transcribing" | "interpreting";

export type OrchestratorState = {
  readonly status: CycleStatus;
  readonly transcript?: string;
  readonly error?: OrchestratorError;
};

export type OrchestratorListener = (state: OrchestratorState) => void;

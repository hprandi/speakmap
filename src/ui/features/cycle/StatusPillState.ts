import type { OrchestratorError } from "../../../orchestrator/OrchestratorError";
import type { OrchestratorState } from "../../../orchestrator/OrchestratorState";

export type StatusPillTone = "idle" | "listening" | "transcribing" | "mapping" | "error";

export type StatusPillKeyHint = "space" | "escape";

export type StatusPillDetail =
  | { readonly kind: "none" }
  | { readonly kind: "hint" }
  | { readonly kind: "transcript"; readonly text: string }
  | { readonly kind: "error"; readonly error: OrchestratorError };

export type StatusPillState = {
  readonly tone: StatusPillTone;
  readonly detail: StatusPillDetail;
  readonly keyHint: StatusPillKeyHint | null;
};

export function toStatusPillState(state: OrchestratorState): StatusPillState {
  switch (state.status) {
    case "idle":
      if (state.error !== undefined) {
        return { tone: "error", detail: { kind: "error", error: state.error }, keyHint: null };
      }
      return { tone: "idle", detail: transcriptOr(state.transcript, { kind: "hint" }), keyHint: "space" };
    case "listening":
      return { tone: "listening", detail: { kind: "none" }, keyHint: "escape" };
    case "transcribing":
      return { tone: "transcribing", detail: { kind: "none" }, keyHint: "escape" };
    case "interpreting":
      return { tone: "mapping", detail: transcriptOr(state.transcript, { kind: "none" }), keyHint: "escape" };
  }
}

function transcriptOr(transcript: string | undefined, fallback: StatusPillDetail): StatusPillDetail {
  return transcript === undefined ? fallback : { kind: "transcript", text: transcript };
}

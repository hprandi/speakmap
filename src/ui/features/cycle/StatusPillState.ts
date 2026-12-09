import type { OrchestratorError } from "../../../orchestrator/OrchestratorError";
import type { OrchestratorState } from "../../../orchestrator/OrchestratorState";

export type StatusPillTone = "idle" | "listening" | "transcribing" | "mapping" | "error";

export type StatusPillKeyHint = "Space" | "Esc";

export type StatusPillDetail =
  | { readonly kind: "none" }
  | { readonly kind: "hint" }
  | { readonly kind: "transcript"; readonly text: string }
  | { readonly kind: "error"; readonly error: OrchestratorError };

export type StatusPillState = {
  readonly tone: StatusPillTone;
  readonly label: string;
  readonly detail: StatusPillDetail;
  readonly keyHint: StatusPillKeyHint | null;
};

export function toStatusPillState(state: OrchestratorState): StatusPillState {
  switch (state.status) {
    case "idle":
      if (state.error !== undefined) {
        return { tone: "error", label: "", detail: { kind: "error", error: state.error }, keyHint: null };
      }
      return { tone: "idle", label: "Ready", detail: transcriptOr(state.transcript, { kind: "hint" }), keyHint: "Space" };
    case "listening":
      return { tone: "listening", label: "Listening", detail: { kind: "none" }, keyHint: "Esc" };
    case "transcribing":
      return { tone: "transcribing", label: "Transcribing", detail: { kind: "none" }, keyHint: "Esc" };
    case "interpreting":
      return { tone: "mapping", label: "Mapping", detail: transcriptOr(state.transcript, { kind: "none" }), keyHint: "Esc" };
  }
}

function transcriptOr(transcript: string | undefined, fallback: StatusPillDetail): StatusPillDetail {
  return transcript === undefined ? fallback : { kind: "transcript", text: transcript };
}

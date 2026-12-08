import type { OrchestratorState } from "../../../orchestrator/OrchestratorState";

export type StatusPillTone = "idle" | "listening" | "transcribing" | "mapping" | "error";

export type StatusPillKeyHint = "Space" | "Esc";

export type StatusPillContent = {
  readonly tone: StatusPillTone;
  readonly label: string;
  readonly detail: string;
  readonly keyHint: StatusPillKeyHint | null;
};

export function statusPillContent(state: OrchestratorState): StatusPillContent {
  switch (state.status) {
    case "idle":
      if (state.errorMessage !== undefined) {
        return { tone: "error", label: "", detail: state.errorMessage, keyHint: null };
      }
      return { tone: "idle", label: "Ready", detail: state.transcript ?? "Hold", keyHint: "Space" };
    case "listening":
      return { tone: "listening", label: "Listening", detail: "", keyHint: "Esc" };
    case "transcribing":
      return { tone: "transcribing", label: "Transcribing", detail: "", keyHint: "Esc" };
    case "interpreting":
      return { tone: "mapping", label: "Mapping", detail: state.transcript ?? "", keyHint: "Esc" };
  }
}

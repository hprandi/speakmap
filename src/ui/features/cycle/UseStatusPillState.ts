import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import { useOrchestratorState } from "../../hooks/UseOrchestratorState";
import { toStatusPillState, type StatusPillState } from "./StatusPillState";

export function useStatusPillState(orchestrator: Orchestrator): StatusPillState {
  return toStatusPillState(useOrchestratorState(orchestrator));
}

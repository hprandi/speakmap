import { useEffect, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import type { MapAutosave } from "../../../editor/autosave/MapAutosave";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import type { MapFileFailure } from "../../../orchestrator/OrchestratorFailure";
import { orchestratorFailureToMessage } from "../../messages/OrchestratorFailureToMessage";
import { useLeavePageWarning } from "./UseLeavePageWarning";

export function useMapAutosave(mapAutosave: MapAutosave, orchestrator: Orchestrator): void {
  const { t } = useTranslation();
  const { behind } = useSyncExternalStore(
    (onChange) => mapAutosave.subscribe(onChange),
    () => mapAutosave.getState(),
  );

  useEffect(() => {
    function report(failure: MapFileFailure) {
      window.alert(orchestratorFailureToMessage(failure, t));
      orchestrator.logFailure(failure);
    }

    const restoreFailure = mapAutosave.takeRestoreFailure();
    if (restoreFailure !== undefined) report({ code: "restore-failed", failure: restoreFailure });
    return mapAutosave.start((detail) => report({ code: "store-failed", detail }));
  }, [mapAutosave, orchestrator, t]);

  useEffect(() => {
    function pickUp() {
      if (document.visibilityState === "visible") mapAutosave.pickUp();
    }

    document.addEventListener("visibilitychange", pickUp);
    window.addEventListener("focus", pickUp);
    return () => {
      document.removeEventListener("visibilitychange", pickUp);
      window.removeEventListener("focus", pickUp);
    };
  }, [mapAutosave]);

  useLeavePageWarning(behind);
}

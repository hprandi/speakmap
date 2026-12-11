import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { ErrorNotice } from "../../../domain/ErrorNotice";
import type { ErrorNoticeQueue } from "../../../notices/ErrorNoticeQueue";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import type { MapFileFailure } from "../../../orchestrator/OrchestratorFailure";
import { orchestratorFailureToMessage } from "../../messages/OrchestratorFailureToMessage";

export function useErrorNotices(errorNotices: ErrorNoticeQueue, orchestrator: Orchestrator): void {
  const { t } = useTranslation();

  useEffect(() => {
    function showPending() {
      for (const notice of errorNotices.take()) {
        const failure = failureOf(notice);
        window.alert(orchestratorFailureToMessage(failure, t));
        orchestrator.logFailure(failure);
      }
    }

    showPending();
    return errorNotices.subscribe(showPending);
  }, [errorNotices, orchestrator, t]);
}

function failureOf(notice: ErrorNotice): MapFileFailure {
  switch (notice.type) {
    case "map-restore-failed":
      return { code: "restore-failed", failure: notice.failure };
    case "map-store-failed":
      return { code: "store-failed", detail: notice.detail };
  }
}

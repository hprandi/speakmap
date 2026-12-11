import type { TFunction } from "i18next";
import type { ErrorNotice } from "../../domain/ErrorNotice";
import { importMapFailureToMessage } from "./OrchestratorFailureToMessage";

export function errorNoticeToMessage(notice: ErrorNotice, t: TFunction): string {
  switch (notice.type) {
    case "map-restore-failed":
      return t("failures.restoreFailed", { failure: importMapFailureToMessage(notice.failure, t) });
    case "map-store-failed":
      return t("failures.storeFailed");
  }
}

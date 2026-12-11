import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { ErrorNoticeQueue } from "../../../notices/ErrorNoticeQueue";
import { errorNoticeToMessage } from "../../messages/ErrorNoticeToMessage";

export function useErrorNotices(errorNotices: ErrorNoticeQueue): void {
  const { t } = useTranslation();

  useEffect(() => errorNotices.subscribe((notice) => window.alert(errorNoticeToMessage(notice, t))), [errorNotices, t]);
}

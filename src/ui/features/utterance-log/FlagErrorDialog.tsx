import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ErrorKind, UtteranceEntry } from "../../../orchestrator/utterance-log/UtteranceLogEntry";

const ERROR_KIND_OPTIONS = [
  { kind: "transcription", labelKey: "utteranceLog.flagDialog.transcription" },
  { kind: "interpretation", labelKey: "utteranceLog.flagDialog.interpretation" },
  { kind: "other", labelKey: "utteranceLog.flagDialog.other" },
] as const satisfies readonly { readonly kind: ErrorKind; readonly labelKey: string }[];

type FlagErrorDialogProps = {
  readonly entry: UtteranceEntry;
  readonly onConfirm: (flaggedErrors: readonly ErrorKind[], errorNote: string) => void;
  readonly onClose: () => void;
};

export function FlagErrorDialog({ entry, onConfirm, onClose }: FlagErrorDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [flaggedErrors, setFlaggedErrors] = useState(entry.flaggedErrors);
  const [errorNote, setErrorNote] = useState(entry.errorNote);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  function toggle(kind: ErrorKind) {
    const flagged = flaggedErrors.includes(kind);
    setFlaggedErrors(
      ERROR_KIND_OPTIONS.map((option) => option.kind).filter((option) =>
        option === kind ? !flagged : flaggedErrors.includes(option),
      ),
    );
  }

  return (
    <dialog ref={dialogRef} className="flag-error-dialog" onClose={onClose}>
      <form method="dialog" onSubmit={() => onConfirm(flaggedErrors, errorNote)}>
        <h3>{t("utteranceLog.flagDialog.title", { id: entry.id })}</h3>
        <fieldset>
          {ERROR_KIND_OPTIONS.map((option) => (
            <label key={option.kind}>
              <input
                type="checkbox"
                checked={flaggedErrors.includes(option.kind)}
                onChange={() => toggle(option.kind)}
              />
              {t(option.labelKey)}
            </label>
          ))}
        </fieldset>
        <label className="flag-error-note">
          {t("utteranceLog.flagDialog.note")}
          <textarea value={errorNote} rows={3} onChange={(event) => setErrorNote(event.target.value)} />
        </label>
        <div className="flag-error-actions">
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {t("utteranceLog.flagDialog.cancel")}
          </button>
          <button type="submit">{t("utteranceLog.flagDialog.confirm")}</button>
        </div>
      </form>
    </dialog>
  );
}

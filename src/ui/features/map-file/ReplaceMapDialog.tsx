import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

type ReplaceMapDialogProps = {
  readonly onConfirm: () => void;
  readonly onClose: () => void;
};

export function ReplaceMapDialog({ onConfirm, onClose }: ReplaceMapDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={dialogRef} className="replace-map-dialog" onClose={onClose}>
      <form method="dialog" onSubmit={onConfirm}>
        <p>{t("mapFile.replaceWarning")}</p>
        <div className="replace-map-actions">
          <button type="button" className="replace-map-cancel" onClick={() => dialogRef.current?.close()}>
            {t("mapFile.cancel")}
          </button>
          <button type="submit" className="replace-map-confirm">
            {t("mapFile.loadAnyway")}
          </button>
        </div>
      </form>
    </dialog>
  );
}

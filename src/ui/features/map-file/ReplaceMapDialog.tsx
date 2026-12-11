import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export type ReplaceMapAction = "new-map" | "import";

const CONFIRM_KEYS = {
  "new-map": "mapFile.newMap",
  import: "mapFile.import",
} as const satisfies Record<ReplaceMapAction, string>;

type ReplaceMapDialogProps = {
  readonly action: ReplaceMapAction;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
};

export function ReplaceMapDialog({ action, onConfirm, onClose }: ReplaceMapDialogProps) {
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
            {t(CONFIRM_KEYS[action])}
          </button>
        </div>
      </form>
    </dialog>
  );
}

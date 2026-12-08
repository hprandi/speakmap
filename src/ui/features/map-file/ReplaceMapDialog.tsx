import { useEffect, useRef } from "react";

type ReplaceMapDialogProps = {
  readonly onConfirm: () => void;
  readonly onClose: () => void;
};

export function ReplaceMapDialog({ onConfirm, onClose }: ReplaceMapDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={dialogRef} className="replace-map-dialog" onClose={onClose}>
      <form method="dialog" onSubmit={onConfirm}>
        <p>You have unsaved changes. Loading another map will discard them.</p>
        <div className="replace-map-actions">
          <button type="button" className="replace-map-cancel" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="replace-map-confirm">Load anyway</button>
        </div>
      </form>
    </dialog>
  );
}

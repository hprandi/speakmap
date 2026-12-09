export type SaveButtonStatus = "empty" | "unsaved" | "saved";

export type SaveButtonState = {
  readonly status: SaveButtonStatus;
  readonly emphasized: boolean;
  readonly disabled: boolean;
};

export type SaveButtonInput = {
  readonly isMapEmpty: boolean;
  readonly hasUnsavedChanges: boolean;
};

export function saveButtonState({ isMapEmpty, hasUnsavedChanges }: SaveButtonInput): SaveButtonState {
  if (isMapEmpty) return { status: "empty", emphasized: false, disabled: true };
  if (hasUnsavedChanges) return { status: "unsaved", emphasized: true, disabled: false };
  return { status: "saved", emphasized: false, disabled: false };
}

export type SaveButtonState = {
  readonly label: "Save" | "Saved";
  readonly emphasized: boolean;
  readonly disabled: boolean;
  readonly accessibleName: string;
};

export type SaveButtonInput = {
  readonly isMapEmpty: boolean;
  readonly hasUnsavedChanges: boolean;
};

export function saveButtonState({ isMapEmpty, hasUnsavedChanges }: SaveButtonInput): SaveButtonState {
  if (isMapEmpty) return { label: "Save", emphasized: false, disabled: true, accessibleName: "Save map" };
  if (hasUnsavedChanges) {
    return { label: "Save", emphasized: true, disabled: false, accessibleName: "Save map, unsaved changes" };
  }
  return { label: "Saved", emphasized: false, disabled: false, accessibleName: "Save map, all changes saved" };
}

import { describe, expect, it } from "vitest";
import { saveButtonState } from "./SaveButtonState";

describe("saveButtonState", () => {
  describe("Unsaved changes are tracked", () => {
    it("when the map has unsaved changes, then the button reads Save and is emphasized", () => {
      // given
      const input = { isMapEmpty: false, hasUnsavedChanges: true };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({
        label: "Save",
        emphasized: true,
        disabled: false,
        accessibleName: "Save map, unsaved changes",
      });
    });

    it("when the map has no unsaved changes, then the button reads Saved and is quiet", () => {
      // given
      const input = { isMapEmpty: false, hasUnsavedChanges: false };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({
        label: "Saved",
        emphasized: false,
        disabled: false,
        accessibleName: "Save map, all changes saved",
      });
    });
  });

  describe("Buttons read Load and Save", () => {
    it("when the map is empty, then the button reads Save and is disabled", () => {
      // given
      const input = { isMapEmpty: true, hasUnsavedChanges: false };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({ label: "Save", emphasized: false, disabled: true, accessibleName: "Save map" });
    });
  });
});

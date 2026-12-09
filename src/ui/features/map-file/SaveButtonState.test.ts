import { describe, expect, it } from "vitest";
import { saveButtonState } from "./SaveButtonState";

describe("saveButtonState", () => {
  describe("Unsaved changes are tracked", () => {
    it("when the map has unsaved changes, then the button is unsaved and emphasized", () => {
      // given
      const input = { isMapEmpty: false, hasUnsavedChanges: true };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({ status: "unsaved", emphasized: true, disabled: false });
    });

    it("when the map has no unsaved changes, then the button is saved and quiet", () => {
      // given
      const input = { isMapEmpty: false, hasUnsavedChanges: false };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({ status: "saved", emphasized: false, disabled: false });
    });
  });

  describe("Buttons read Load and Save", () => {
    it("when the map is empty, then the button is empty and disabled", () => {
      // given
      const input = { isMapEmpty: true, hasUnsavedChanges: false };

      // when
      const state = saveButtonState(input);

      // then
      expect(state).toEqual({ status: "empty", emphasized: false, disabled: true });
    });
  });
});

import { describe, expect, it } from "vitest";
import { toStatusPillState } from "./StatusPillState";

describe("toStatusPillState", () => {
  describe("Status is always visible", () => {
    it("when the app is idle, then it shows Ready with the hint to hold Space", () => {
      // given
      const state = { status: "idle" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "idle", label: "Ready", detail: "Hold", keyHint: "Space" });
    });

    it("when the speech is being transcribed, then it shows Transcribing with the Esc hint", () => {
      // given
      const state = { status: "transcribing" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "transcribing", label: "Transcribing", detail: "", keyHint: "Esc" });
    });
  });

  describe("Last utterance is shown", () => {
    it("when the utterance is being interpreted, then it shows Mapping with its transcript", () => {
      // given
      const state = { status: "interpreting", transcript: "add fado dinner under food" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "mapping",
        label: "Mapping",
        detail: "add fado dinner under food",
        keyHint: "Esc",
      });
    });

    it("when the cycle has returned to idle, then it shows Ready with the last transcript", () => {
      // given
      const state = { status: "idle", transcript: "add fado dinner under food" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "idle",
        label: "Ready",
        detail: "add fado dinner under food",
        keyHint: "Space",
      });
    });

    it("when the user is speaking, then it shows Listening without a transcript", () => {
      // given
      const state = { status: "listening" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "listening", label: "Listening", detail: "", keyHint: "Esc" });
    });
  });

  describe("Errors leave the map unchanged and the app usable", () => {
    it("when the cycle ended with an error, then it shows the message without a label or key hint", () => {
      // given
      const state = {
        status: "idle",
        transcript: "add desserts",
        errorMessage: "Nothing to change: there is no node called “Desserts”.",
      } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "error",
        label: "",
        detail: "Nothing to change: there is no node called “Desserts”.",
        keyHint: null,
      });
    });
  });
});

import { describe, expect, it } from "vitest";
import { toStatusPillState } from "./StatusPillState";

describe("toStatusPillState", () => {
  describe("Status is always visible", () => {
    it("when the app is idle, then it shows the idle tone with the hint and the Space key", () => {
      // given
      const state = { status: "idle" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "idle", detail: { kind: "hint" }, keyHint: "space" });
    });

    it("when the speech is being transcribed, then it shows the transcribing tone with the Escape key", () => {
      // given
      const state = { status: "transcribing" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "transcribing", detail: { kind: "none" }, keyHint: "escape" });
    });
  });

  describe("Last utterance is shown", () => {
    it("when the utterance is being interpreted, then it shows the mapping tone with its transcript", () => {
      // given
      const state = { status: "interpreting", transcript: "add fado dinner under food" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "mapping",
        detail: { kind: "transcript", text: "add fado dinner under food" },
        keyHint: "escape",
      });
    });

    it("when the cycle has returned to idle, then it shows the idle tone with the last transcript", () => {
      // given
      const state = { status: "idle", transcript: "add fado dinner under food" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "idle",
        detail: { kind: "transcript", text: "add fado dinner under food" },
        keyHint: "space",
      });
    });

    it("when the user is speaking, then it shows the listening tone without a transcript", () => {
      // given
      const state = { status: "listening" } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({ tone: "listening", detail: { kind: "none" }, keyHint: "escape" });
    });
  });

  describe("Errors leave the map unchanged and the app usable", () => {
    it("when the cycle ended with an error, then it shows the error without a key hint", () => {
      // given
      const state = {
        status: "idle",
        transcript: "add desserts",
        failure: { code: "rejected", failure: { code: "missing-node", nodeId: 9 } },
      } as const;

      // when
      const pillState = toStatusPillState(state);

      // then
      expect(pillState).toEqual({
        tone: "error",
        detail: { kind: "failure", failure: { code: "rejected", failure: { code: "missing-node", nodeId: 9 } } },
        keyHint: null,
      });
    });
  });
});

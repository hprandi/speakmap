import { describe, expect, it } from "vitest";
import type { OrchestratorError } from "../../orchestrator/OrchestratorError";
import { errorMessage } from "./ErrorMessage";

describe("errorMessage", () => {
  describe("Errors leave the map unchanged and the app usable", () => {
    it.each<[OrchestratorError, string]>([
      [
        { code: "transcription-failed", reason: "unsupported" },
        "This browser cannot transcribe speech. Use Chrome, Edge or Safari.",
      ],
      [
        { code: "transcription-failed", reason: "microphone-denied" },
        "Microphone access is required. Allow it in your browser and try again.",
      ],
      [
        { code: "transcription-failed", reason: "microphone-unavailable" },
        "No microphone was found. Connect one and try again.",
      ],
      [
        { code: "transcription-failed", reason: "network" },
        "Speech recognition needs a network connection. Check it and try again.",
      ],
      [{ code: "transcription-failed", reason: "unknown" }, "Speech recognition failed. Please try again."],
    ])("when the transcription fails with %o, then the message explains it", (error, message) => {
      // when
      const text = errorMessage(error);

      // then
      expect(text).toBe(message);
    });

    it.each<[OrchestratorError, string]>([
      [
        { code: "interpretation-failed", reason: "refused" },
        "Claude declined to interpret this. Try saying it differently.",
      ],
      [
        { code: "interpretation-failed", reason: "truncated-response" },
        "Claude's answer was cut off. Please try again.",
      ],
      [
        { code: "interpretation-failed", reason: "malformed-response" },
        "Claude's answer could not be understood. Please try again.",
      ],
      [
        { code: "interpretation-failed", reason: "empty-response" },
        "Claude's answer had no operations. Please try again.",
      ],
      [
        { code: "interpretation-failed", reason: "invalid-key" },
        "The Anthropic API key is invalid. Check it and try again.",
      ],
      [
        { code: "interpretation-failed", reason: "rate-limited" },
        "Too many requests to the Anthropic API. Wait a moment and try again.",
      ],
      [
        { code: "interpretation-failed", reason: "network" },
        "Could not reach the Anthropic API. Check your connection and try again.",
      ],
      [{ code: "interpretation-failed", reason: "aborted" }, "The interpretation was cancelled."],
      [
        { code: "interpretation-failed", reason: "api-error", status: 503 },
        "The Anthropic API returned an error (503). Please try again.",
      ],
      [
        { code: "interpretation-failed", reason: "api-error" },
        "The Anthropic API returned an error (unknown). Please try again.",
      ],
      [
        { code: "interpretation-failed", reason: "unexpected" },
        "The interpretation failed unexpectedly. Please try again.",
      ],
      [{ code: "unexpected" }, "Something went wrong. Please try again."],
    ])("when the interpretation fails with %o, then the message explains it", (error, message) => {
      // when
      const text = errorMessage(error);

      // then
      expect(text).toBe(message);
    });

    it.each<[OrchestratorError, string]>([
      [{ code: "rejected", rejection: { code: "missing-node", nodeId: 9 } }, "Node 9 does not exist."],
      [{ code: "rejected", rejection: { code: "empty-text" } }, "A node cannot have an empty text."],
      [
        { code: "rejected", rejection: { code: "node-under-own-descendant", nodeId: 2 } },
        "Node 2 cannot be under its own descendant.",
      ],
      [
        { code: "rejected", rejection: { code: "multiple-roots", nodeIds: [1, 4] } },
        "Nodes 1 and 4 are both roots.",
      ],
      [{ code: "rejected", rejection: { code: "no-operations" } }, "There are no operations to apply."],
      [{ code: "rejected", rejection: { code: "undo-not-first" } }, "Undo must come first."],
      [{ code: "rejected", rejection: { code: "nothing-to-undo" } }, "There is nothing to undo."],
    ])("when the operations are rejected with %o, then the message gives the reason", (error, message) => {
      // when
      const text = errorMessage(error);

      // then
      expect(text).toBe(message);
    });
  });

  describe("Interpretation errors are shown", () => {
    it("when the interpretation returns an error, then its message is shown as written", () => {
      // given
      const error: OrchestratorError = {
        code: "interpretation-returned-error",
        message: "Não havia nenhuma ideia para adicionar.",
      };

      // when
      const text = errorMessage(error);

      // then
      expect(text).toBe("Não havia nenhuma ideia para adicionar.");
    });
  });

  describe("Save and load errors are shown", () => {
    it.each<[OrchestratorError, string]>([
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "invalid-json" } },
        "Could not load pricing.json: The file is not valid JSON.",
      ],
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "not-a-map-file" } },
        "Could not load pricing.json: The file is not a Speakmap map.",
      ],
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "newer-version" } },
        "Could not load pricing.json: The file was saved by a newer version of Speakmap.",
      ],
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "wrong-field-types" } },
        "Could not load pricing.json: The file has fields of the wrong type.",
      ],
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "missing-node", nodeId: 9 } },
        "Could not load pricing.json: Node 9 does not exist.",
      ],
      [
        { code: "load-failed", fileName: "pricing.json", problem: { code: "repeated-label", nodeId: 3 } },
        "Could not load pricing.json: Label 3 is used by more than one node.",
      ],
      [
        {
          code: "load-failed",
          fileName: "pricing.json",
          problem: { code: "next-label-not-above", nextId: 4, highest: 5 },
        },
        "Could not load pricing.json: The next label 4 is not above the highest label 5.",
      ],
      [
        {
          code: "load-failed",
          fileName: "pricing.json",
          problem: { code: "invalid-history-entry", entry: 2, problem: { code: "multiple-roots", nodeIds: [1, 4] } },
        },
        "Could not load pricing.json: History entry 2: Nodes 1 and 4 are both roots.",
      ],
      [{ code: "load-while-busy" }, "A map cannot be loaded while an utterance is in progress."],
      [
        { code: "save-failed", detail: "The folder cannot be written." },
        "Could not save the map: The folder cannot be written.",
      ],
    ])("when saving or loading fails with %o, then the message explains it", (error, message) => {
      // when
      const text = errorMessage(error);

      // then
      expect(text).toBe(message);
    });
  });
});

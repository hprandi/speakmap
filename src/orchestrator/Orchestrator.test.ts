import { describe, expect, it, vi } from "vitest";
import { InterpretationError } from "../domain/Interpreter";
import { TranscriptionError } from "../domain/Transcriber";
import { fileWithMissingParent, loadedHistory, loadedMap, validFile } from "./testing/MapFileFixtures";
import { setupOrchestrator, speak, speakUntilInterpreting } from "./testing/OrchestratorTestContext";

describe("Orchestrator", () => {
  describe("One utterance, one cycle", () => {
    it("when an utterance is spoken, then its operations are applied to the graph", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;
      expect(graphStore.getGraph().nodes).toEqual([{ id: 1, text: "Subscription" }]);
    });

    it("when interpreting, then the interpreter gets the transcript, the current graph and the language", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setupOrchestrator();
      graphStore.apply([{ type: "add_node", text: "Product" }]);
      orchestrator.startCapture("pt-BR");
      void orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      expect(interpreter.calls[0]).toMatchObject({
        transcript: "what about a subscription",
        graph: graphStore.getGraph(),
        language: "pt-BR",
      });
    });

    it("when pressing, then the transcriber starts in the given language", () => {
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("pt-BR");
      expect(transcriber.startedWith).toEqual(["pt-BR"]);
    });
  });

  describe("Status is always visible", () => {
    it("when created, then the status is idle", () => {
      expect(setupOrchestrator().orchestrator.getState().status).toBe("idle");
    });

    it("when a cycle runs, then the status goes idle, listening, transcribing, interpreting and back to idle", async () => {
      const { transcriber, interpreter, orchestrator, statuses } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      expect(orchestrator.getState().status).toBe("listening");

      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));

      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("interpreting"));

      interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;
      expect(statuses).toEqual(["listening", "transcribing", "interpreting", "idle"]);
    });

    it("when releasing without listening, then nothing happens", async () => {
      const { orchestrator, statuses } = setupOrchestrator();
      await orchestrator.stopCapture();
      expect(statuses).toEqual([]);
    });
  });

  describe("Transcriber only stopped after release tail", () => {
    it("when releasing, then the transcriber is stopped only after the tail", async () => {
      // given
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");

      // when
      void orchestrator.stopCapture();

      // then
      expect(transcriber.stopCount).toBe(0);
      await vi.waitFor(() => expect(transcriber.stopCount).toBe(1));
    });

    it("when cancelling during the tail, then nothing is transcribed", async () => {
      // given
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      transcriber.transcript.resolve("what about a subscription");
      orchestrator.startCapture("en-US");

      // when
      const cycle = orchestrator.stopCapture();
      orchestrator.cancel();
      await cycle;

      // then
      expect(orchestrator.getState().status).toBe("idle");
      expect(transcriber.cancelCount).toBe(1);
      expect(transcriber.stopCount).toBe(0);
      expect(interpreter.calls).toHaveLength(0);
    });

    it("when pressing during the tail, then no new utterance starts and the transcriber is stopped once", async () => {
      // given
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      transcriber.transcript.resolve("what about a subscription");
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();

      // when
      orchestrator.startCapture("en-US");
      void orchestrator.stopCapture();
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;

      // then
      expect(transcriber.startedWith).toEqual(["en-US"]);
      expect(transcriber.stopCount).toBe(1);
      expect(interpreter.calls[0].transcript).toBe("what about a subscription");
    });
  });

  describe("Last utterance is shown", () => {
    it("when the utterance is transcribed, then the state keeps its transcript", async () => {
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(orchestrator.getState().transcript).toBe("what about a subscription"));
      interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;
      expect(orchestrator.getState()).toEqual({ status: "idle", transcript: "what about a subscription" });
    });
  });

  describe("Push-to-talk is disabled while processing", () => {
    it("when capture starts while interpreting, then it is ignored and the status stays interpreting", async () => {
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      void orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
      expect(orchestrator.getState().status).toBe("interpreting");
    });

    it("when capture starts while transcribing, then it is ignored", async () => {
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      void orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
      expect(orchestrator.getState().status).toBe("transcribing");
    });

    it("when capture starts while listening, then it is ignored", () => {
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
    });
  });

  describe("Empty utterance is discarded", () => {
    it("when the transcript is empty, then nothing is interpreted and the status goes back to idle", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setupOrchestrator();
      const before = graphStore.getGraph();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("");
      await cycle;
      expect(interpreter.calls).toHaveLength(0);
      expect(orchestrator.getState().status).toBe("idle");
      expect(graphStore.getGraph()).toBe(before);
    });
  });

  describe("Undo goes through the normal cycle", () => {
    it("when the interpreter returns undo, then the last utterance is reverted and the status goes back to idle", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setupOrchestrator();
      graphStore.apply([{ type: "add_node", text: "Product" }]);
      graphStore.apply([{ type: "add_node", text: "Subscription", parentId: 1 }]);
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("undo that");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      interpreter.result.resolve({ operations: [{ type: "undo" }] });
      await cycle;
      expect(graphStore.getGraph().nodes.map((node) => node.id)).toEqual([1]);
      expect(orchestrator.getState().status).toBe("idle");
    });
  });

  describe("Errors leave the graph unchanged and the app usable", () => {
    it("when transcription fails, then the status goes back to idle and the graph is unchanged", async () => {
      const { transcriber, graphStore, orchestrator } = setupOrchestrator();
      const before = graphStore.getGraph();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      transcriber.transcript.reject(new Error("microphone denied"));
      await cycle;
      expect(orchestrator.getState().status).toBe("idle");
      expect(graphStore.getGraph()).toBe(before);
    });

    it("when interpretation fails, then the status goes back to idle and the graph is unchanged", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setupOrchestrator();
      const before = graphStore.getGraph();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      interpreter.result.reject(new Error("network"));
      await cycle;
      expect(orchestrator.getState().status).toBe("idle");
      expect(graphStore.getGraph()).toBe(before);
    });

    it("when starting fails, then the status stays idle", () => {
      const { transcriber, orchestrator } = setupOrchestrator();
      transcriber.start = () => {
        throw new Error("unsupported");
      };
      orchestrator.startCapture("en-US");
      expect(orchestrator.getState().status).toBe("idle");
    });

    it("when a cycle failed, then a new cycle can start", async () => {
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      transcriber.transcript.reject(new Error("network"));
      await cycle;
      orchestrator.startCapture("en-US");
      expect(orchestrator.getState().status).toBe("listening");
    });
  });

  describe("Errors leave the map unchanged and the app usable", () => {
    it("when the transcription fails, then the error is its code", async () => {
      // given
      const { transcriber, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));

      // when
      transcriber.transcript.reject(new TranscriptionError("microphone-denied"));
      await cycle;

      // then
      expect(orchestrator.getState().error).toEqual({ code: "transcription-failed", reason: "microphone-denied" });
    });

    it("when the interpretation fails, then the error is its code", async () => {
      // given
      const context = setupOrchestrator();
      const { cycle } = await speakUntilInterpreting(context, "add pricing");

      // when
      context.interpreter.result.reject(new InterpretationError("truncated-response"));
      await cycle;

      // then
      expect(context.orchestrator.getState().error).toEqual({
        code: "interpretation-failed",
        reason: "truncated-response",
      });
    });

    it("when the API returns an error, then the error carries its status", async () => {
      // given
      const context = setupOrchestrator();
      const { cycle } = await speakUntilInterpreting(context, "add pricing");

      // when
      context.interpreter.result.reject(new InterpretationError("api-error", 503));
      await cycle;

      // then
      expect(context.orchestrator.getState().error).toEqual({
        code: "interpretation-failed",
        reason: "api-error",
        status: 503,
      });
    });

    it("when the operations are rejected, then the error carries the rejection", async () => {
      // given
      const context = setupOrchestrator();

      // when
      await speak(context, "under 9, pricing", [{ type: "add_node", text: "Pricing", parentId: 9 }]);

      // then
      expect(context.orchestrator.getState().error).toEqual({
        code: "rejected",
        rejection: { code: "missing-node", nodeId: 9 },
      });
    });

    it("when something unexpected fails, then the error is unexpected", async () => {
      // given
      const context = setupOrchestrator();
      const { cycle } = await speakUntilInterpreting(context, "add pricing");

      // when
      context.interpreter.result.reject(new Error("boom"));
      await cycle;

      // then
      expect(context.orchestrator.getState().error).toEqual({ code: "unexpected" });
    });
  });

  describe("Interpretation errors are shown", () => {
    it("when the interpretation returns an error, then the error carries its message as written", async () => {
      // given
      const context = setupOrchestrator();
      const { cycle } = await speakUntilInterpreting(context, "hmm, deixa eu pensar");

      // when
      context.interpreter.result.resolve({ error: { message: "Não havia nenhuma ideia para adicionar." } });
      await cycle;

      // then
      expect(context.orchestrator.getState().error).toEqual({
        code: "interpretation-returned-error",
        message: "Não havia nenhuma ideia para adicionar.",
      });
    });
  });

  describe("Entries keep the inputs and the outcome", () => {
    it("when an utterance is rejected, then its entry keeps the reason as a code", async () => {
      // given
      const context = setupOrchestrator();

      // when
      await speak(context, "under 9, pricing", [{ type: "add_node", text: "Pricing", parentId: 9 }]);

      // then
      expect(context.utteranceLog.getEntries().at(-1)).toMatchObject({
        kind: "utterance",
        outcome: "rejected",
        reason: { code: "rejected", rejection: { code: "missing-node", nodeId: 9 } },
      });
    });
  });

  describe("Cancel the current utterance", () => {
    it("when cancelling while listening, then recording stops, nothing is interpreted and the status is idle", async () => {
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      orchestrator.cancel();
      await orchestrator.stopCapture();
      expect(transcriber.cancelCount).toBe(1);
      expect(interpreter.calls).toHaveLength(0);
      expect(orchestrator.getState().status).toBe("idle");
    });

    it("when cancelling while transcribing, then a late transcript is ignored", async () => {
      const { transcriber, interpreter, orchestrator } = setupOrchestrator();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      orchestrator.cancel();
      transcriber.transcript.resolve("what about a subscription");
      await cycle;
      expect(interpreter.calls).toHaveLength(0);
      expect(orchestrator.getState().status).toBe("idle");
    });

    it("when cancelling while interpreting, then the request is aborted and a late result leaves the graph unchanged", async () => {
      const context = setupOrchestrator();
      const before = context.graphStore.getGraph();
      const { cycle } = await speakUntilInterpreting(context, "what about a subscription");
      context.orchestrator.cancel();
      expect(context.interpreter.calls[0].signal.aborted).toBe(true);
      context.interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;
      expect(context.graphStore.getGraph()).toBe(before);
      expect(context.orchestrator.getState().status).toBe("idle");
    });

    it("when a cancelled interpretation fails afterwards, then no error is shown", async () => {
      const context = setupOrchestrator();
      const { cycle } = await speakUntilInterpreting(context, "what about a subscription");
      context.orchestrator.cancel();
      context.interpreter.result.reject(new Error("aborted"));
      await cycle;
      expect(context.orchestrator.getState().error).toBeUndefined();
    });
  });

  describe("Map can be loaded from a file", () => {
    it("when a valid file is loaded, then the map and its history are replaced", async () => {
      // given
      const context = setupOrchestrator();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.graphStore.getGraph()).toEqual(loadedMap);
      expect(context.graphStore.getHistory()).toEqual(loadedHistory);
    });

    it("when a file is loaded after an error, then the error is cleared", async () => {
      // given
      const context = setupOrchestrator();
      await speak(context, "under 9, pricing", [{ type: "add_node", text: "Pricing", parentId: 9 }]);

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.orchestrator.getState().error).toBeUndefined();
    });
  });

  describe("Invalid files are rejected", () => {
    it("when a rejected file is loaded, then the map is unchanged and the user is told the file and the reason", async () => {
      // given
      const context = setupOrchestrator();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);
      const before = context.graphStore.getGraph();

      // when
      context.orchestrator.loadMap("pricing.json", fileWithMissingParent);

      // then
      expect(context.graphStore.getGraph()).toBe(before);
      expect(context.orchestrator.getState().error).toEqual({
        code: "load-failed",
        fileName: "pricing.json",
        problem: { code: "missing-node", nodeId: 9 },
      });
    });
  });

  describe("Load waits for the utterance in progress", () => {
    it("when a file is loaded while an utterance is being interpreted, then the map is unchanged and the user is told why", async () => {
      // given
      const context = setupOrchestrator();
      await speakUntilInterpreting(context, "add product");
      const before = context.graphStore.getGraph();

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.graphStore.getGraph()).toBe(before);
      expect(context.orchestrator.getState()).toMatchObject({
        status: "interpreting",
        error: { code: "load-while-busy" },
      });
    });
  });

  describe("Save and load errors are shown", () => {
    it("when a save error is reported, then the error carries the browser's text", () => {
      // given
      const context = setupOrchestrator();

      // when
      context.orchestrator.reportError({ code: "save-failed", detail: "The folder cannot be written." });

      // then
      expect(context.orchestrator.getState().error).toEqual({
        code: "save-failed",
        detail: "The folder cannot be written.",
      });
    });
  });

  describe("Save and load errors are recorded", () => {
    it("when a rejected file is loaded, then an error entry keeps the error as a code", () => {
      // given
      const context = setupOrchestrator();

      // when
      context.orchestrator.loadMap("pricing.json", fileWithMissingParent);

      // then
      expect(context.utteranceLog.getEntries().at(-1)).toEqual({
        kind: "error",
        id: "E1",
        time: expect.any(String),
        error: { code: "load-failed", fileName: "pricing.json", problem: { code: "missing-node", nodeId: 9 } },
      });
    });
  });

  describe("Observable state", () => {
    it("when an observer unsubscribes, then it is no longer notified", () => {
      const { orchestrator } = setupOrchestrator();
      const listener = vi.fn();
      const unsubscribe = orchestrator.subscribe(listener);
      unsubscribe();
      orchestrator.startCapture("en-US");
      expect(listener).not.toHaveBeenCalled();
    });
  });
});

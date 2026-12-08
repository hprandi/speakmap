import { describe, expect, it, vi } from "vitest";
import { TranscriptionError } from "../domain/Transcriber";
import type { Graph } from "../domain/Graph";
import type { Operation } from "../domain/Operation";
import { GraphStore } from "../editor/GraphStore";
import { MapFileCodec } from "../editor/MapFileCodec";
import { FakeInterpreter } from "./fakes/FakeInterpreter";
import { FakeTranscriber } from "./fakes/FakeTranscriber";
import { Orchestrator } from "./Orchestrator";
import type { CycleStatus } from "./OrchestratorState";
import { UtteranceLog } from "./utterance-log/UtteranceLog";

function setup() {
  const transcriber = new FakeTranscriber();
  const interpreter = new FakeInterpreter();
  const graphStore = new GraphStore();
  const utteranceLog = new UtteranceLog();
  const orchestrator = new Orchestrator({
    transcriber,
    interpreter,
    graphStore,
    utteranceLog,
    releaseTailMs: 0,
  });
  const statuses: CycleStatus[] = [];
  orchestrator.subscribe((state) => statuses.push(state.status));
  return { transcriber, interpreter, graphStore, utteranceLog, orchestrator, statuses };
}

/** Runs a cycle up to the interpreter call. The cycle is wrapped because awaiting a returned promise would wait for it. */
async function speakUntilInterpreting(context: ReturnType<typeof setup>, transcript: string) {
  context.orchestrator.startCapture("en-US");
  const cycle = context.orchestrator.stopCapture();
  context.transcriber.transcript.resolve(transcript);
  await vi.waitFor(() => expect(context.interpreter.calls).toHaveLength(1));
  return { cycle };
}

/** Runs a whole cycle whose interpretation returns the given operations. */
async function speak(context: ReturnType<typeof setup>, transcript: string, operations: Operation[]) {
  context.transcriber.transcript.resolve(transcript);
  context.interpreter.result.resolve({ operations });
  context.orchestrator.startCapture("en-US");
  await context.orchestrator.stopCapture();
}

const loadedMap: Graph = {
  nodes: [
    { id: 1, text: "Business" },
    { id: 3, text: "Pricing", parentId: 1 },
  ],
  focusId: 3,
  nextId: 7,
};
const loadedHistory: Graph[] = [{ nodes: [{ id: 1, text: "Business" }], focusId: 1, nextId: 2 }];
const validFile = new MapFileCodec().encode(loadedMap, loadedHistory, new Date("2026-12-08T14:30:00.000Z"));
const fileWithMissingParent = JSON.stringify({
  format: "speakmap-map",
  version: 1,
  savedAt: "2026-12-08T14:30:00.000Z",
  map: { nodes: [{ id: 1, text: "Business" }, { id: 2, text: "Pricing", parentId: 9 }], nextId: 3 },
  history: [],
});

describe("Orchestrator", () => {
  describe("One utterance, one cycle", () => {
    it("when an utterance is spoken, then its operations are applied to the graph", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      interpreter.result.resolve({ operations: [{ type: "add_node", text: "Subscription" }] });
      await cycle;
      expect(graphStore.getGraph().nodes).toEqual([{ id: 1, text: "Subscription" }]);
    });

    it("when interpreting, then the interpreter gets the transcript, the current graph and the language", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setup();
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
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("pt-BR");
      expect(transcriber.startedWith).toEqual(["pt-BR"]);
    });
  });

  describe("Status is always visible", () => {
    it("when created, then the status is idle", () => {
      expect(setup().orchestrator.getState().status).toBe("idle");
    });

    it("when a cycle runs, then the status goes idle, listening, transcribing, interpreting and back to idle", async () => {
      const { transcriber, interpreter, orchestrator, statuses } = setup();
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
      const { orchestrator, statuses } = setup();
      await orchestrator.stopCapture();
      expect(statuses).toEqual([]);
    });
  });

  describe("Transcriber only stopped after release tail", () => {
    it("when releasing, then the transcriber is stopped only after the tail", async () => {
      // given
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("en-US");

      // when
      void orchestrator.stopCapture();

      // then
      expect(transcriber.stopCount).toBe(0);
      await vi.waitFor(() => expect(transcriber.stopCount).toBe(1));
    });

    it("when cancelling during the tail, then nothing is transcribed", async () => {
      // given
      const { transcriber, interpreter, orchestrator } = setup();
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
      const { transcriber, interpreter, orchestrator } = setup();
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
      const { transcriber, interpreter, orchestrator } = setup();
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
      const { transcriber, interpreter, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      void orchestrator.stopCapture();
      transcriber.transcript.resolve("what about a subscription");
      await vi.waitFor(() => expect(interpreter.calls).toHaveLength(1));
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
      expect(orchestrator.getState().status).toBe("interpreting");
    });

    it("when capture starts while transcribing, then it is ignored", async () => {
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      void orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
      expect(orchestrator.getState().status).toBe("transcribing");
    });

    it("when capture starts while listening, then it is ignored", () => {
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      orchestrator.startCapture("en-US");
      expect(transcriber.startedWith).toEqual(["en-US"]);
    });
  });

  describe("Empty utterance is discarded", () => {
    it("when the transcript is empty, then nothing is interpreted and the status goes back to idle", async () => {
      const { transcriber, interpreter, graphStore, orchestrator } = setup();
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
      const { transcriber, interpreter, graphStore, orchestrator } = setup();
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
      const { transcriber, graphStore, orchestrator } = setup();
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
      const { transcriber, interpreter, graphStore, orchestrator } = setup();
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
      const { transcriber, orchestrator } = setup();
      transcriber.start = () => {
        throw new Error("unsupported");
      };
      orchestrator.startCapture("en-US");
      expect(orchestrator.getState().status).toBe("idle");
    });

    it("when a cycle failed, then a new cycle can start", async () => {
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      transcriber.transcript.reject(new Error("network"));
      await cycle;
      orchestrator.startCapture("en-US");
      expect(orchestrator.getState().status).toBe("listening");
    });
  });

  describe("Error messages", () => {
    it("when a step fails, then the user message for that failure is shown", async () => {
      const { transcriber, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      const cycle = orchestrator.stopCapture();
      await vi.waitFor(() => expect(orchestrator.getState().status).toBe("transcribing"));
      transcriber.transcript.reject(new TranscriptionError("microphone-denied"));
      await cycle;
      expect(orchestrator.getState().errorMessage).toBe(
        "Microphone access is required. Allow it in your browser and try again.",
      );
    });
  });

  describe("Cancel the current utterance", () => {
    it("when cancelling while listening, then recording stops, nothing is interpreted and the status is idle", async () => {
      const { transcriber, interpreter, orchestrator } = setup();
      orchestrator.startCapture("en-US");
      orchestrator.cancel();
      await orchestrator.stopCapture();
      expect(transcriber.cancelCount).toBe(1);
      expect(interpreter.calls).toHaveLength(0);
      expect(orchestrator.getState().status).toBe("idle");
    });

    it("when cancelling while transcribing, then a late transcript is ignored", async () => {
      const { transcriber, interpreter, orchestrator } = setup();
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
      const context = setup();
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
      const context = setup();
      const { cycle } = await speakUntilInterpreting(context, "what about a subscription");
      context.orchestrator.cancel();
      context.interpreter.result.reject(new Error("aborted"));
      await cycle;
      expect(context.orchestrator.getState().errorMessage).toBeUndefined();
    });
  });

  describe("Map can be loaded from a file", () => {
    it("when a valid file is loaded, then the map and its history are replaced", async () => {
      // given
      const context = setup();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.graphStore.getGraph()).toEqual(loadedMap);
      expect(context.graphStore.getHistory()).toEqual(loadedHistory);
    });

    it("when a file is loaded after an error, then the error message is cleared", async () => {
      // given
      const context = setup();
      await speak(context, "under 9, pricing", [{ type: "add_node", text: "Pricing", parentId: 9 }]);

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.orchestrator.getState().errorMessage).toBeUndefined();
    });
  });

  describe("Invalid files are rejected", () => {
    it("when a rejected file is loaded, then the map is unchanged and the user is told the file and the reason", async () => {
      // given
      const context = setup();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);
      const before = context.graphStore.getGraph();

      // when
      context.orchestrator.loadMap("pricing.json", fileWithMissingParent);

      // then
      expect(context.graphStore.getGraph()).toBe(before);
      expect(context.orchestrator.getState().errorMessage).toBe("Could not load pricing.json: Node 9 does not exist.");
    });
  });

  describe("Load waits for the utterance in progress", () => {
    it("when a file is loaded while an utterance is being interpreted, then the map is unchanged and the user is told why", async () => {
      // given
      const context = setup();
      await speakUntilInterpreting(context, "add product");
      const before = context.graphStore.getGraph();

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.graphStore.getGraph()).toBe(before);
      expect(context.orchestrator.getState()).toMatchObject({
        status: "interpreting",
        errorMessage: "A map cannot be loaded while an utterance is in progress.",
      });
    });
  });

  describe("Map loads are recorded", () => {
    it("when a file is loaded, then a load entry keeps the file name and the loaded map", () => {
      // given
      const context = setup();

      // when
      context.orchestrator.loadMap("pricing.json", validFile);

      // then
      expect(context.utteranceLog.getEntries()).toEqual([
        { kind: "map-loaded", id: "L1", time: expect.any(String), fileName: "pricing.json", graph: loadedMap },
      ]);
    });
  });

  describe("Save and load errors are recorded", () => {
    it("when a file is rejected, then an error entry keeps the message and no load entry is added", () => {
      // given
      const context = setup();

      // when
      context.orchestrator.loadMap("pricing.json", fileWithMissingParent);

      // then
      expect(context.utteranceLog.getEntries()).toEqual([
        {
          kind: "error",
          id: "E1",
          time: expect.any(String),
          message: "Could not load pricing.json: Node 9 does not exist.",
        },
      ]);
    });

    it("when a save error is reported, then the user is told and an error entry keeps the message", () => {
      // given
      const context = setup();

      // when
      context.orchestrator.reportError("Could not save the map: The folder cannot be written.");

      // then
      expect(context.orchestrator.getState().errorMessage).toBe("Could not save the map: The folder cannot be written.");
      expect(context.utteranceLog.getEntries()).toEqual([
        {
          kind: "error",
          id: "E1",
          time: expect.any(String),
          message: "Could not save the map: The folder cannot be written.",
        },
      ]);
    });
  });

  describe("Entries have utterance ids", () => {
    it("when loads and errors come between utterances, then each kind counts its own ids", async () => {
      // given
      const context = setup();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);
      context.orchestrator.loadMap("broken.json", "not json {");
      context.orchestrator.loadMap("pricing.json", validFile);

      // when
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);

      // then
      expect(context.utteranceLog.getEntries().map((entry) => entry.id)).toEqual(["U1", "E1", "L1", "U2"]);
    });
  });

  describe("Log can be saved", () => {
    it("when the log is saved, then each entry names its kind", async () => {
      // given
      const context = setup();
      await speak(context, "add product", [{ type: "add_node", text: "Product" }]);
      context.orchestrator.loadMap("broken.json", "not json {");
      context.orchestrator.loadMap("pricing.json", validFile);

      // when
      const saved = JSON.parse(context.utteranceLog.toJson());

      // then
      expect(saved.entries.map((entry: { kind: string }) => entry.kind)).toEqual(["utterance", "error", "map-loaded"]);
    });
  });

  describe("Observable state", () => {
    it("when an observer unsubscribes, then it is no longer notified", () => {
      const { orchestrator } = setup();
      const listener = vi.fn();
      const unsubscribe = orchestrator.subscribe(listener);
      unsubscribe();
      orchestrator.startCapture("en-US");
      expect(listener).not.toHaveBeenCalled();
    });
  });
});

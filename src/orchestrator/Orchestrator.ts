import { EMPTY_GRAPH } from "../domain/Graph";
import { InterpretationError, type Interpreter } from "../domain/Interpreter";
import type { Language } from "../domain/Language";
import { TranscriptionError, type Transcriber } from "../domain/Transcriber";
import type { GraphStore } from "../editor/GraphStore";
import { MapFileCodec } from "../editor/MapFileCodec";
import type { Cycle } from "./Cycle";
import type { CycleFailure, MapFileFailure } from "./OrchestratorFailure";
import type { OrchestratorListener, OrchestratorState } from "./OrchestratorState";
import type { UtteranceLog } from "./utterance-log/UtteranceLog";
import type { UtteranceOutcome } from "./utterance-log/UtteranceLogEntry";

const DEFAULT_RELEASE_TAIL_MS = 500;

export type OrchestratorDependencies = {
  readonly transcriber: Transcriber;
  readonly interpreter: Interpreter;
  readonly graphStore: GraphStore;
  readonly utteranceLog: UtteranceLog;
  readonly releaseTailMs?: number;
};

export class Orchestrator {
  private readonly transcriber: Transcriber;
  private readonly interpreter: Interpreter;
  private readonly graphStore: GraphStore;
  private readonly utteranceLog: UtteranceLog;
  private readonly releaseTailMs: number;
  private readonly listeners = new Set<OrchestratorListener>();
  private readonly mapFileCodec = new MapFileCodec();
  private state: OrchestratorState = { status: "idle" };
  private cycle?: Cycle;

  constructor({
    transcriber,
    interpreter,
    graphStore,
    utteranceLog,
    releaseTailMs = DEFAULT_RELEASE_TAIL_MS,
  }: OrchestratorDependencies) {
    this.transcriber = transcriber;
    this.interpreter = interpreter;
    this.graphStore = graphStore;
    this.utteranceLog = utteranceLog;
    this.releaseTailMs = releaseTailMs;
  }

  getState(): OrchestratorState {
    return this.state;
  }

  subscribe(listener: OrchestratorListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  startCapture(language: Language): void {
    if (this.state.status !== "idle") return;

    const cycle: Cycle = {
      abortController: new AbortController(),
      language,
      graphBefore: this.graphStore.getGraph()
    };
    this.cycle = cycle;
    try {
      this.transcriber.start(language);
      this.setState({ status: "listening" });
    } catch (error) {
      this.fail(cycle, error);
    }
  }

  async stopCapture(): Promise<void> {
    const cycle = this.cycle;
    if (this.state.status !== "listening" || cycle === undefined) return;

    await wait(this.releaseTailMs);
    if (cycle !== this.cycle || this.state.status !== "listening") return;

    try {
      this.setState({ status: "transcribing" });
      const transcript = (await this.transcriber.stop()).trim();
      if (cycle !== this.cycle) return;
      if (transcript === "") {
        this.finish(cycle, "empty");
        return;
      }

      cycle.transcript = transcript;
      this.setState({ status: "interpreting", transcript });
      const result = await this.interpreter.interpret(
        transcript,
        this.graphStore.getGraph(),
        cycle.language,
        cycle.abortController.signal,
      );
      if (cycle !== this.cycle) return;
      cycle.interpretation = result;

      if ("error" in result) {
        this.finish(cycle, "interpretation-error", {
          code: "interpretation-returned-error",
          message: result.error.message,
        });
        return;
      }

      const applied = this.graphStore.apply(result.operations);
      if (applied.ok) this.finish(cycle, "applied");
      else this.finish(cycle, "rejected", { code: "rejected", failure: applied.failure });
    } catch (error) {
      if (cycle === this.cycle) this.fail(cycle, error);
    }
  }

  loadMap(fileName: string, text: string): void {
    if (this.state.status !== "idle") {
      this.reportFailure({ code: "load-while-busy" });
      return;
    }

    const decoded = this.mapFileCodec.decode(text);
    if (!decoded.ok) {
      this.reportFailure({ code: "load-failed", fileName, failure: decoded.failure });
      return;
    }

    this.graphStore.replace(decoded.graph, decoded.history);
    this.utteranceLog.recordLoad(fileName, decoded.graph);
    this.setState({ status: "idle", transcript: this.state.transcript });
  }

  newMap(): void {
    if (this.state.status !== "idle") return;

    this.graphStore.replace(EMPTY_GRAPH, []);
    this.setState({ status: "idle", transcript: this.state.transcript });
  }

  logFailure(failure: MapFileFailure): void {
    this.utteranceLog.recordFailure(failure);
  }

  reportFailure(failure: MapFileFailure): void {
    this.utteranceLog.recordFailure(failure);
    this.setState({ ...this.state, failure });
  }

  cancel(): void {
    const cycle = this.cycle;
    if (this.state.status === "idle" || cycle === undefined) return;

    this.transcriber.cancel();
    cycle.abortController.abort();
    this.cycle = undefined;
    this.finish(cycle, "cancelled");
  }

  private fail(cycle: Cycle, error: unknown): void {
    const outcome = cycle.transcript === undefined ? "transcription-error" : "interpretation-error";
    this.finish(cycle, outcome, failureOf(error));
  }

  private finish(cycle: Cycle, outcome: UtteranceOutcome, failure?: CycleFailure): void {
    this.utteranceLog.record(cycle, outcome, this.graphStore.getGraph(), failure);
    this.setState({ status: "idle", transcript: this.state.transcript, failure });
  }

  private setState(state: OrchestratorState): void {
    this.state = state;
    for (const listener of this.listeners) listener(state);
  }
}

function failureOf(error: unknown): CycleFailure {
  if (error instanceof TranscriptionError) return { code: "transcription-failed", reason: error.reason };
  if (error instanceof InterpretationError) {
    const { reason, status } = error;
    return status === undefined ? { code: "interpretation-failed", reason } : { code: "interpretation-failed", reason, status };
  }
  return { code: "unexpected" };
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

import type { Graph } from "../../domain/Graph";
import type { Cycle } from "../Cycle";
import type { CycleFailure, MapFileFailure } from "../OrchestratorFailure";
import type { ErrorKind, UtteranceLogEntry, UtteranceOutcome } from "./UtteranceLogEntry";

export type UtteranceLogListener = (entries: readonly UtteranceLogEntry[]) => void;

export class UtteranceLog {
  private entries: readonly UtteranceLogEntry[] = [];
  private readonly listeners = new Set<UtteranceLogListener>();

  getEntries(): readonly UtteranceLogEntry[] {
    return this.entries;
  }

  subscribe(listener: UtteranceLogListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  record(cycle: Cycle, outcome: UtteranceOutcome, graphAfter: Graph, failure?: CycleFailure): void {
    const entry: UtteranceLogEntry = {
      kind: "utterance",
      id: this.nextId("utterance", "U"),
      time: new Date().toISOString(),
      language: cycle.language,
      transcript: cycle.transcript,
      interpretation: cycle.interpretation,
      outcome,
      failure,
      graphBefore: cycle.graphBefore,
      graphAfter,
      flaggedErrors: [],
      errorNote: "",
    };
    this.add(entry);
  }

  recordLoad(fileName: string, graph: Graph): void {
    const id = this.nextId("map-loaded", "L");
    this.add({ kind: "map-loaded", id, time: new Date().toISOString(), fileName, graph });
  }

  recordFailure(failure: MapFileFailure): void {
    this.add({ kind: "error", id: this.nextId("error", "E"), time: new Date().toISOString(), failure });
  }

  flagErrors(id: string, flaggedErrors: readonly ErrorKind[], errorNote: string): void {
    this.setEntries(
      this.entries.map((entry) =>
        entry.kind === "utterance" && entry.id === id ? { ...entry, flaggedErrors, errorNote } : entry,
      ),
    );
  }

  toJson(): string {
    return JSON.stringify({ entries: this.entries }, null, 2);
  }

  private nextId(kind: UtteranceLogEntry["kind"], prefix: string): string {
    const count = this.entries.filter((entry) => entry.kind === kind).length;
    return `${prefix}${count + 1}`;
  }

  private add(entry: UtteranceLogEntry): void {
    this.setEntries([...this.entries, entry]);
  }

  private setEntries(entries: readonly UtteranceLogEntry[]): void {
    this.entries = entries;
    for (const listener of this.listeners) listener(entries);
  }
}

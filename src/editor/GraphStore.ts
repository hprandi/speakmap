import { EMPTY_GRAPH, type Graph } from "../domain/Graph";
import type { Operation } from "../domain/Operation";
import type { ApplyFailure } from "../domain/ApplyFailure";
import { OperationApplier, type ApplyResult, type EditOperation } from "./OperationApplier";

export type GraphStoreState = {
  readonly graph: Graph;
  readonly hasUnsavedChanges: boolean;
};

export type GraphListener = (state: GraphStoreState) => void;

export class GraphStore {
  private graph: Graph;
  private history: Graph[];
  private lastSavedGraph: Graph;
  private state: GraphStoreState;
  private readonly listeners = new Set<GraphListener>();
  private readonly applier: OperationApplier;

  constructor(
    graph: Graph = EMPTY_GRAPH,
    history: readonly Graph[] = [],
    applier: OperationApplier = new OperationApplier(),
  ) {
    this.graph = graph;
    this.history = [...history];
    this.lastSavedGraph = graph;
    this.state = { graph, hasUnsavedChanges: false };
    this.applier = applier;
  }

  getGraph(): Graph {
    return this.graph;
  }

  getState(): GraphStoreState {
    return this.state;
  }

  getHistory(): readonly Graph[] {
    return [...this.history];
  }

  replace(graph: Graph, history: readonly Graph[]): void {
    this.history = [...history];
    this.lastSavedGraph = graph;
    this.setCurrentGraph(graph);
  }

  markSaved(graph: Graph): void {
    this.lastSavedGraph = graph;
    this.publish();
  }

  subscribe(listener: GraphListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  apply(operations: readonly Operation[]): ApplyResult {
    const startsWithUndo = operations[0]?.type === "undo";
    const rest = startsWithUndo ? operations.slice(1) : operations;
    if (!rest.every(isEdit)) return this.reject({ code: "undo-not-first" });

    return startsWithUndo ? this.undoThenApply(rest) : this.applyEdits(rest);
  }

  private applyEdits(edits: readonly EditOperation[]): ApplyResult {
    const result = this.applier.apply(this.graph, edits);
    if (!result.ok) return result;

    this.history.push(this.graph);
    this.setCurrentGraph(result.graph);
    return result;
  }

  private undoThenApply(edits: readonly EditOperation[]): ApplyResult {
    const restored = this.history.at(-1);
    if (restored === undefined) return this.reject({ code: "nothing-to-undo" });

    if (edits.length === 0) {
      this.history.pop();
      this.setCurrentGraph(restored);
      return { ok: true, graph: restored };
    }

    const result = this.applier.apply(restored, edits);
    if (!result.ok) return result;

    this.setCurrentGraph(result.graph);
    return result;
  }

  private setCurrentGraph(graph: Graph): void {
    this.graph = graph;
    this.publish();
  }

  private publish(): void {
    this.state = { graph: this.graph, hasUnsavedChanges: this.graph !== this.lastSavedGraph };
    for (const listener of this.listeners) listener(this.state);
  }

  private reject(failure: ApplyFailure): ApplyResult {
    return { ok: false, failure };
  }
}

function isEdit(operation: Operation): operation is EditOperation {
  return operation.type !== "undo";
}

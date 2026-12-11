import type { Graph } from "../domain/Graph";
import type { Operation } from "../domain/Operation";
import type { ApplyFailure } from "../domain/ApplyFailure";
import type { MapStorage } from "../domain/MapStorage";
import { OperationApplier, type ApplyResult, type EditOperation } from "./OperationApplier";

export type GraphStoreState = {
  readonly graph: Graph;
};

export type GraphListener = (state: GraphStoreState) => void;

export class GraphStore {
  private readonly storage: MapStorage;
  private readonly applier: OperationApplier;
  private readonly listeners = new Set<GraphListener>();
  private state: GraphStoreState;

  constructor(storage: MapStorage, applier: OperationApplier = new OperationApplier()) {
    this.storage = storage;
    this.applier = applier;
    this.state = { graph: storage.get().graph };
  }

  getGraph(): Graph {
    return this.storage.get().graph;
  }

  getState(): GraphStoreState {
    return this.state;
  }

  getHistory(): readonly Graph[] {
    return [...this.storage.get().history];
  }

  replace(graph: Graph, history: readonly Graph[]): void {
    this.change(graph, history);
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
    const { graph, history } = this.storage.get();
    const result = this.applier.apply(graph, edits);
    if (!result.ok) return result;

    this.change(result.graph, [...history, graph]);
    return result;
  }

  private undoThenApply(edits: readonly EditOperation[]): ApplyResult {
    const { history } = this.storage.get();
    const restored = history.at(-1);
    if (restored === undefined) return this.reject({ code: "nothing-to-undo" });

    if (edits.length === 0) {
      this.change(restored, history.slice(0, -1));
      return { ok: true, graph: restored };
    }

    const result = this.applier.apply(restored, edits);
    if (!result.ok) return result;

    this.change(result.graph, history);
    return result;
  }

  private change(graph: Graph, history: readonly Graph[]): void {
    this.storage.save(graph, history);
    this.state = { graph };
    for (const listener of this.listeners) listener(this.state);
  }

  private reject(failure: ApplyFailure): ApplyResult {
    return { ok: false, failure };
  }
}

function isEdit(operation: Operation): operation is EditOperation {
  return operation.type !== "undo";
}

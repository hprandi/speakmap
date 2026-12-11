import { EMPTY_GRAPH, type Graph } from "../../../domain/Graph";
import type { MapStorage, StoredMap } from "../../../domain/MapStorage";

export class InMemoryMapStorage implements MapStorage {
  private current: StoredMap;

  constructor(graph: Graph = EMPTY_GRAPH, history: readonly Graph[] = []) {
    this.current = { graph, history: [...history] };
  }

  get(): StoredMap {
    return this.current;
  }

  set(graph: Graph, history: readonly Graph[]): void {
    this.current = { graph, history: [...history] };
  }
}

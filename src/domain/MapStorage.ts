import type { Graph } from "./Graph";

export type StoredMap = {
  readonly graph: Graph;
  readonly history: readonly Graph[];
};

export type MapStorage = {
  get(): StoredMap;
  set(graph: Graph, history: readonly Graph[]): void;
};

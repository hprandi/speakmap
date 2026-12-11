import type { Graph } from "./Graph";

export type StoredMap = {
  readonly graph: Graph;
  readonly history: readonly Graph[];
};

export type MapStorage = {
  load(): StoredMap | undefined;
  save(graph: Graph, history: readonly Graph[]): void;
};

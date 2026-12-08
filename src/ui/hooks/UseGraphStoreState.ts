import { useSyncExternalStore } from "react";
import type { GraphStore, GraphStoreState } from "../../editor/GraphStore";

export function useGraphStoreState(graphStore: GraphStore): GraphStoreState {
  return useSyncExternalStore(
    (onChange) => graphStore.subscribe(onChange),
    () => graphStore.getState(),
  );
}

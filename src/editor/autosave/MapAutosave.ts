import type { Graph } from "../../domain/Graph";
import type { ImportMapFailure } from "../../domain/ImportMapFailure";
import type { GraphStore } from "../GraphStore";
import { MapFileCodec } from "../MapFileCodec";
import type { MapStorage } from "./MapStorage";

export type MapAutosaveState = {
  readonly behind: boolean;
};

export type MapAutosaveListener = (state: MapAutosaveState) => void;

export type WriteFailureListener = (detail: string) => void;

export class MapAutosave {
  private readonly mapStorage: MapStorage;
  private readonly graphStore: GraphStore;
  private readonly codec: MapFileCodec;
  private readonly now: () => Date;
  private readonly listeners = new Set<MapAutosaveListener>();
  private state: MapAutosaveState = { behind: false };
  private knownText: string | null = null;
  private pickingUp = false;
  private restoreFailure?: ImportMapFailure;
  private writeFailureReported = false;

  constructor(
    mapStorage: MapStorage,
    graphStore: GraphStore,
    codec: MapFileCodec = new MapFileCodec(),
    now: () => Date = () => new Date(),
  ) {
    this.mapStorage = mapStorage;
    this.graphStore = graphStore;
    this.codec = codec;
    this.now = now;
  }

  getState(): MapAutosaveState {
    return this.state;
  }

  subscribe(listener: MapAutosaveListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  restore(): void {
    const text = this.mapStorage.get();
    if (text === null) return;

    const decoded = this.codec.decode(text);
    if (!decoded.ok) {
      this.restoreFailure = decoded.failure;
      return;
    }

    this.knownText = text;
    this.graphStore.replace(decoded.graph, decoded.history);
  }

  takeRestoreFailure(): ImportMapFailure | undefined {
    const failure = this.restoreFailure;
    this.restoreFailure = undefined;
    return failure;
  }

  start(onFirstWriteFailure: WriteFailureListener): () => void {
    return this.graphStore.subscribe(({ graph }) => {
      if (!this.pickingUp) this.write(graph, onFirstWriteFailure);
    });
  }

  pickUp(): void {
    const text = this.mapStorage.get();
    if (text === null || text === this.knownText) return;

    const decoded = this.codec.decode(text);
    if (!decoded.ok) return;

    this.knownText = text;
    this.pickingUp = true;
    try {
      this.graphStore.replace(decoded.graph, decoded.history);
    } finally {
      this.pickingUp = false;
    }
  }

  private write(graph: Graph, onFirstWriteFailure: WriteFailureListener): void {
    const text = this.codec.encode(graph, this.graphStore.getHistory(), this.now());
    try {
      this.mapStorage.set(text);
      this.knownText = text;
      this.setBehind(false);
    } catch (error) {
      this.setBehind(true);
      if (this.writeFailureReported) return;
      this.writeFailureReported = true;
      onFirstWriteFailure(error instanceof Error ? error.message : String(error));
    }
  }

  private setBehind(behind: boolean): void {
    if (this.state.behind === behind) return;
    this.state = { behind };
    for (const listener of this.listeners) listener(this.state);
  }
}

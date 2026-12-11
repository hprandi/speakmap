import type { Graph } from "../../domain/Graph";
import type { MapStorage, StoredMap } from "../../domain/MapStorage";
import { MapFileCodec } from "../../editor/MapFileCodec";
import type { ErrorNoticeQueue } from "../../notices/ErrorNoticeQueue";

const STORAGE_KEY = "speakmap.map";

export class BrowserMapStorage implements MapStorage {
  private readonly notices: ErrorNoticeQueue;
  private readonly storage: Storage;
  private readonly codec: MapFileCodec;
  private readonly now: () => Date;
  private storeFailureNoticed = false;

  constructor(
    notices: ErrorNoticeQueue,
    storage: Storage = localStorage,
    codec: MapFileCodec = new MapFileCodec(),
    now: () => Date = () => new Date(),
  ) {
    this.notices = notices;
    this.storage = storage;
    this.codec = codec;
    this.now = now;
  }

  load(): StoredMap | undefined {
    const text = this.storage.getItem(STORAGE_KEY);
    if (text === null) return undefined;

    const decoded = this.codec.decode(text);
    if (!decoded.ok) {
      this.notices.publish({ type: "map-restore-failed", failure: decoded.failure });
      return undefined;
    }
    return { graph: decoded.graph, history: decoded.history };
  }

  save(graph: Graph, history: readonly Graph[]): void {
    try {
      this.storage.setItem(STORAGE_KEY, this.codec.encode(graph, history, this.now()));
    } catch (error) {
      if (this.storeFailureNoticed) return;
      this.storeFailureNoticed = true;
      this.notices.publish({ type: "map-store-failed", detail: error instanceof Error ? error.message : String(error) });
    }
  }
}

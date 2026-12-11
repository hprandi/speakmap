import { describe, expect, it } from "vitest";
import { EMPTY_GRAPH, type Graph } from "../../../domain/Graph";
import type { ErrorNotice } from "../../../domain/ErrorNotice";
import { ErrorNoticeQueue } from "../../../notices/ErrorNoticeQueue";
import { BrowserMapStorage } from "./BrowserMapStorage";

type MemoryStorage = Storage & { failWrites: boolean };

function memoryStorage(): MemoryStorage {
  const items = new Map<string, string>();
  const storage = {
    failWrites: false,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (storage.failWrites) throw new Error("The quota has been exceeded.");
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
  return storage as unknown as MemoryStorage;
}

function received(queue: ErrorNoticeQueue): ErrorNotice[] {
  const notices: ErrorNotice[] = [];
  queue.subscribe((notice) => notices.push(notice));
  return notices;
}

const productOnly: Graph = { nodes: [{ id: 1, text: "Product" }], focusId: 1, nextId: 2 };

describe("BrowserMapStorage", () => {
  describe("Invalid stored map is discarded", () => {
    it("when the stored map was written by a newer version, then the map is empty and a restore failure is noticed", () => {
      // given
      const storage = memoryStorage();
      storage.setItem(
        "speakmap.map",
        JSON.stringify({ format: "speakmap-map", version: 2, savedAt: "2026-12-11T10:00:00.000Z", map: productOnly, history: [] }),
      );
      const notices = new ErrorNoticeQueue();

      // when
      const mapStorage = new BrowserMapStorage(notices, storage);

      // then
      expect(mapStorage.get()).toEqual({ graph: EMPTY_GRAPH, history: [] });
      expect(received(notices)).toEqual([{ type: "map-restore-failed", failure: { code: "newer-version" } }]);
    });
  });

  describe("A failed write is reported once", () => {
    it("when two writes fail, then one store failure is noticed", () => {
      // given
      const storage = memoryStorage();
      storage.failWrites = true;
      const notices = new ErrorNoticeQueue();
      const mapStorage = new BrowserMapStorage(notices, storage);

      // when
      mapStorage.set(productOnly, []);
      mapStorage.set(productOnly, []);

      // then
      expect(received(notices)).toEqual([{ type: "map-store-failed" }]);
    });
  });
});

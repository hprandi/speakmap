import { describe, expect, it } from "vitest";
import { EMPTY_GRAPH, type Graph } from "../../domain/Graph";
import type { Operation } from "../../domain/Operation";
import { GraphStore } from "../GraphStore";
import { MapFileCodec } from "../MapFileCodec";
import { MapAutosave } from "./MapAutosave";
import { MapStorage } from "./MapStorage";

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

function openTab(storage: Storage) {
  const graphStore = new GraphStore();
  const autosave = new MapAutosave(new MapStorage(storage), graphStore);
  autosave.restore();
  const writeFailures: string[] = [];
  autosave.start((detail) => writeFailures.push(detail));
  return { graphStore, autosave, writeFailures };
}

function storedText(storage: Storage): string | null {
  return new MapStorage(storage).get();
}

function storedGraph(storage: Storage): Graph | undefined {
  const text = storedText(storage);
  if (text === null) return undefined;
  const decoded = codec.decode(text);
  return decoded.ok ? decoded.graph : undefined;
}

function add(text: string, parentId?: number): Operation {
  return parentId === undefined ? { type: "add_node", text } : { type: "add_node", text, parentId };
}

const codec = new MapFileCodec();

const productOnly: Graph = { nodes: [{ id: 1, text: "Product" }], focusId: 1, nextId: 2 };
const productWithPricing: Graph = {
  nodes: [
    { id: 1, text: "Product" },
    { id: 2, text: "Pricing", parentId: 1 },
  ],
  focusId: 2,
  nextId: 3,
};

describe("MapAutosave", () => {
  describe("Map is stored after every change", () => {
    it("when an utterance is applied, then the stored map has its nodes", () => {
      // given
      const storage = memoryStorage();
      const { graphStore } = openTab(storage);

      // when
      graphStore.apply([add("Product")]);

      // then
      expect(storedGraph(storage)?.nodes).toEqual([{ id: 1, text: "Product" }]);
    });

    it("when an utterance is rejected, then the stored map is not written", () => {
      // given
      const storage = memoryStorage();
      const { graphStore } = openTab(storage);
      graphStore.apply([add("Product")]);
      const before = storedText(storage);

      // when
      graphStore.apply([add("Pricing", 9)]);

      // then
      expect(storedText(storage)).toBe(before);
    });
  });

  describe("Stored map is restored when the app opens", () => {
    it("when the app opens with a stored map, then its map, focus and undo history are restored", () => {
      // given
      const storage = memoryStorage();
      new MapStorage(storage).set(codec.encode(productWithPricing, [productOnly], new Date()));

      // when
      const { graphStore } = openTab(storage);

      // then
      expect(graphStore.getGraph()).toEqual(productWithPricing);
      expect(graphStore.getHistory()).toEqual([productOnly]);
    });
  });

  describe("Invalid stored map is discarded", () => {
    it("when the stored map was written by a newer version, then the map is empty and the reason is given", () => {
      // given
      const storage = memoryStorage();
      new MapStorage(storage).set(JSON.stringify({ format: "speakmap-map", version: 2, map: productOnly, history: [] }));
      const graphStore = new GraphStore();
      const autosave = new MapAutosave(new MapStorage(storage), graphStore);

      // when
      autosave.restore();

      // then
      expect(graphStore.getGraph()).toEqual(EMPTY_GRAPH);
      expect(autosave.takeRestoreFailure()).toEqual({ code: "newer-version" });
    });
  });

  describe("Tabs pick up the stored map", () => {
    it("when another tab stored a change, then the map and its history are replaced", () => {
      // given
      const storage = memoryStorage();
      const tabA = openTab(storage);
      const tabB = openTab(storage);
      tabA.graphStore.apply([add("Product")]);
      tabA.graphStore.apply([add("Pricing", 1)]);

      // when
      tabB.autosave.pickUp();

      // then
      expect(tabB.graphStore.getGraph()).toEqual(tabA.graphStore.getGraph());
      expect(tabB.graphStore.getHistory()).toEqual(tabA.graphStore.getHistory());
    });

    it("when a map is picked up, then it is not written back", () => {
      // given
      const storage = memoryStorage();
      const tabA = openTab(storage);
      const tabB = openTab(storage);
      tabA.graphStore.apply([add("Product")]);
      const writtenByA = storedText(storage);

      // when
      tabB.autosave.pickUp();

      // then
      expect(tabB.graphStore.getGraph()).toEqual(tabA.graphStore.getGraph());
      expect(storedText(storage)).toBe(writtenByA);
    });

    it("when the stored map is the one the tab wrote, then the map is kept", () => {
      // given
      const storage = memoryStorage();
      const tab = openTab(storage);
      tab.graphStore.apply([add("Product")]);
      const before = tab.graphStore.getGraph();

      // when
      tab.autosave.pickUp();

      // then
      expect(tab.graphStore.getGraph()).toBe(before);
    });

    it("when the stored map is invalid, then the map is kept", () => {
      // given
      const storage = memoryStorage();
      const tab = openTab(storage);
      tab.graphStore.apply([add("Product")]);
      const before = tab.graphStore.getGraph();
      new MapStorage(storage).set("not json");

      // when
      tab.autosave.pickUp();

      // then
      expect(tab.graphStore.getGraph()).toBe(before);
    });
  });

  describe("A failed write is reported once", () => {
    it("when changes cannot be stored, then only the first failure is reported and the map keeps the changes", () => {
      // given
      const storage = memoryStorage();
      const { graphStore, writeFailures } = openTab(storage);
      storage.failWrites = true;

      // when
      graphStore.apply([add("Product")]);
      graphStore.apply([add("Pricing", 1)]);

      // then
      expect(writeFailures).toEqual(["The quota has been exceeded."]);
      expect(graphStore.getGraph().nodes.map((node) => node.id)).toEqual([1, 2]);
    });
  });

  describe("Leaving the page warns about unsaved changes", () => {
    it("when a change cannot be stored and a later one is, then the map is behind only in between", () => {
      // given
      const storage = memoryStorage();
      const { graphStore, autosave } = openTab(storage);
      const behindStates: boolean[] = [];
      autosave.subscribe((state) => behindStates.push(state.behind));

      // when
      storage.failWrites = true;
      graphStore.apply([add("Product")]);

      // then
      expect(autosave.getState().behind).toBe(true);

      // when
      storage.failWrites = false;
      graphStore.apply([add("Pricing", 1)]);

      // then
      expect(autosave.getState().behind).toBe(false);
      expect(behindStates).toEqual([true, false]);
    });
  });
});

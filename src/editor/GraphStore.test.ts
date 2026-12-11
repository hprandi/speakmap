import { describe, expect, it, vi } from "vitest";
import { EMPTY_GRAPH, type Graph } from "../domain/Graph";
import type { Operation } from "../domain/Operation";
import { ErrorNoticeQueue } from "../notices/ErrorNoticeQueue";
import { BrowserMapStorage } from "../storage/browser/BrowserMapStorage";
import { InMemoryMapStorage } from "../storage/memory/InMemoryMapStorage";
import { GraphStore } from "./GraphStore";

function add(text: string, parentId?: number): Operation {
  return parentId === undefined ? { type: "add_node", text } : { type: "add_node", text, parentId };
}

function rename(id: number, text: string): Operation {
  return { type: "set_text", id, text };
}

function focus(id: number): Operation {
  return { type: "set_focus", id };
}

const undo: Operation = { type: "undo" };

function idsOf(graph: Graph): number[] {
  return graph.nodes.map((node) => node.id);
}

type MemoryStorage = Storage & { failWrites: boolean; writes: number };

function memoryStorage(): MemoryStorage {
  const items = new Map<string, string>();
  const storage = {
    failWrites: false,
    writes: 0,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (storage.failWrites) throw new Error("The quota has been exceeded.");
      storage.writes++;
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
  return storage as unknown as MemoryStorage;
}

function openOn(storage: Storage): GraphStore {
  return new GraphStore(new BrowserMapStorage(new ErrorNoticeQueue(), storage));
}

const productOnly: Graph = { nodes: [{ id: 1, text: "Product" }], focusId: 1, nextId: 2 };
const productWithSize: Graph = {
  nodes: [
    { id: 1, text: "Product" },
    { id: 2, text: "Size", parentId: 1 },
  ],
  focusId: 2,
  nextId: 3,
};

// Utterances: [1], [2], [3], then one utterance with [4, 5]. Node 5 has focus.
function storeWithFiveNodes(): GraphStore {
  const store = new GraphStore(new InMemoryMapStorage());
  store.apply([add("Product")]);
  store.apply([add("Pricing", 1)]);
  store.apply([add("Monthly", 2)]);
  store.apply([add("Annual", 3), add("Audience", 1)]);
  return store;
}

describe("GraphStore", () => {
  describe("Map starts empty", () => {
    it("when created, then the map has no nodes and no focus", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());

      // when
      const graph = store.getGraph();

      // then
      expect(graph).toEqual(EMPTY_GRAPH);
    });

    it("when opened with nothing stored, then the map is empty", () => {
      // given
      const storage = memoryStorage();

      // when
      const store = openOn(storage);

      // then
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });
  });

  describe("Map is stored after every change", () => {
    it("when an utterance is applied, then reopening shows the map", () => {
      // given
      const storage = memoryStorage();
      const store = openOn(storage);

      // when
      store.apply([add("Product")]);

      // then
      expect(openOn(storage).getGraph()).toEqual(productOnly);
    });

    it("when an utterance is undone, then reopening shows the map before it", () => {
      // given
      const storage = memoryStorage();
      const store = openOn(storage);
      store.apply([add("Product")]);
      store.apply([add("Size", 1)]);

      // when
      store.apply([undo]);

      // then
      expect(openOn(storage).getGraph()).toEqual(productOnly);
    });

    it("when the map is replaced, then reopening shows the new map and history", () => {
      // given
      const storage = memoryStorage();
      const store = openOn(storage);

      // when
      store.replace(productWithSize, [EMPTY_GRAPH, productOnly]);

      // then
      const reopened = openOn(storage);
      expect(reopened.getGraph()).toEqual(productWithSize);
      expect(reopened.getHistory()).toEqual([EMPTY_GRAPH, productOnly]);
    });

    it("when the store opens or an utterance is rejected, then nothing is written", () => {
      // given
      const storage = memoryStorage();
      storage.setItem("speakmap.map", "not json");
      storage.writes = 0;

      // when
      const store = openOn(storage);
      store.apply([add("Size", 9)]);

      // then
      expect(storage.writes).toBe(0);
    });
  });

  describe("Stored map is restored when the app opens", () => {
    it("when opened on a stored map, then its map, focus and undo history are restored", () => {
      // given
      const storage = memoryStorage();
      openOn(storage).replace(productWithSize, [EMPTY_GRAPH, productOnly]);

      // when
      const store = openOn(storage);

      // then
      expect(store.getGraph()).toEqual(productWithSize);
      expect(store.apply([undo])).toEqual({ ok: true, graph: productOnly });
    });
  });

  describe("A failed write is reported once", () => {
    it("when the map cannot be stored, then the map keeps the change", () => {
      // given
      const storage = memoryStorage();
      const store = openOn(storage);
      storage.failWrites = true;

      // when
      store.apply([add("Product")]);

      // then
      expect(store.getGraph()).toEqual(productOnly);
    });
  });

  describe("Store can start from a given state", () => {
    it("when created with a map, then the map is that map", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage(productWithSize));

      // when
      const graph = store.getGraph();

      // then
      expect(graph).toEqual(productWithSize);
    });

    it("when created with a history and the utterance is an undo, then the map goes back to the last map of the history", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage(productWithSize, [productOnly]));

      // when
      const result = store.apply([undo]);

      // then
      expect(result.ok).toBe(true);
      expect(store.getGraph()).toEqual(productOnly);
    });
  });

  describe("Operations from one utterance apply all or nothing", () => {
    it("when the operations are valid, then the map is replaced", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());

      // when
      const result = store.apply([add("Product")]);

      // then
      expect(result.ok).toBe(true);
      expect(store.getGraph().nodes).toEqual([{ id: 1, text: "Product" }]);
    });

    it("when the operations are rejected, then the map is unchanged and the failure is returned", () => {
      // given
      const store = storeWithFiveNodes();
      const before = store.getGraph();

      // when
      const result = store.apply([add("Discount", 9)]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "missing-node", nodeId: 9 } });
      expect(store.getGraph()).toBe(before);
    });

    it("when an utterance was rejected, then undo still reverts the last applied one", () => {
      // given
      const store = storeWithFiveNodes();
      store.apply([add("Discount", 9)]);

      // when
      store.apply([undo]);

      // then
      expect(idsOf(store.getGraph())).toEqual([1, 2, 3]);
    });
  });

  describe("Undo reverts the last utterance", () => {
    it("when the last utterance added two nodes, then undo removes both and restores the focus", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      store.apply([undo]);

      // then
      expect(idsOf(store.getGraph())).toEqual([1, 2, 3]);
      expect(store.getGraph().focusId).toBe(3);
    });

    it("when a node was undone, then the next node reuses its label", () => {
      // given
      const store = storeWithFiveNodes();
      store.apply([undo]);

      // when
      store.apply([add("Discount", 1)]);

      // then
      expect(store.getGraph().nodes.at(-1)?.id).toBe(4);
    });

    it("when undoing repeatedly, then each undo reverts the utterance before, back to the empty map", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      for (let i = 0; i < 4; i++) store.apply([undo]);

      // then
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });

    it("when undoing past the oldest entry of the history, then nothing is left to undo", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage(productWithSize, [productOnly]));
      store.apply([undo]);

      // when
      const result = store.apply([undo]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "nothing-to-undo" } });
      expect(store.getGraph()).toBe(productOnly);
    });

    it("when undo is followed by other operations, then they apply to the restored map, and a further undo removes them", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      const result = store.apply([undo, add("Price", 2)]);

      // then
      expect(result.ok).toBe(true);
      expect(store.getGraph().nodes.slice(3)).toEqual([{ id: 4, text: "Price", parentId: 2 }]);

      // when
      store.apply([undo]);

      // then
      expect(idsOf(store.getGraph())).toEqual([1, 2, 3]);
    });

    it("when undo is not the first operation, then it is rejected and the map is unchanged", () => {
      // given
      const store = storeWithFiveNodes();
      const before = store.getGraph();

      // when
      const result = store.apply([add("Discount", 1), undo]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "undo-not-first" } });
      expect(store.getGraph()).toBe(before);
    });

    it("when undo comes twice in one utterance, then it is rejected", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      const result = store.apply([undo, undo]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "undo-not-first" } });
    });

    it("when there is nothing to undo, then it is rejected and the map is unchanged", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());

      // when
      const result = store.apply([undo]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "nothing-to-undo" } });
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });

    it("when there is nothing to undo before other operations, then it is rejected", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());

      // when
      const result = store.apply([undo, add("Product")]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "nothing-to-undo" } });
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });

    it("when the operations after undo fail, then the undo is not applied either", () => {
      // given
      const store = storeWithFiveNodes();
      const before = store.getGraph();

      // when
      const result = store.apply([undo, add("Price", 9)]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "missing-node", nodeId: 9 } });
      expect(store.getGraph()).toBe(before);

      // when
      store.apply([undo]);

      // then
      expect(idsOf(store.getGraph())).toEqual([1, 2, 3]);
    });
  });

  describe("Every applied utterance is kept for undo", () => {
    it("when utterances are applied, then the history holds the map before each, oldest first", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());
      store.apply([add("Product")]);
      const afterFirst = store.getGraph();

      // when
      store.apply([add("Pricing", 1)]);

      // then
      expect(store.getHistory()).toEqual([EMPTY_GRAPH, afterFirst]);
    });

    it("when an utterance only moved the focus, then undo restores the previous focus", () => {
      // given
      const store = storeWithFiveNodes();
      store.apply([focus(3)]);

      // when
      store.apply([undo]);

      // then
      expect(store.getGraph().focusId).toBe(5);
    });

    it("when an utterance left the map as it was, then undo reverts that utterance and not the one before", () => {
      // given
      const store = storeWithFiveNodes();
      store.apply([rename(3, "Monthly")]);

      // when
      store.apply([undo]);

      // then
      expect(idsOf(store.getGraph())).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe("Map can be loaded from a file", () => {
    it("when the state is replaced, then the map and history are the given ones", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      store.replace(productWithSize, [EMPTY_GRAPH, productOnly]);

      // then
      expect(store.getState()).toEqual({ graph: productWithSize });
      expect(store.getHistory()).toEqual([EMPTY_GRAPH, productOnly]);
    });

    it("when a node is added after a replace, then it is labeled from the loaded next label", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());
      store.replace({ ...productWithSize, nextId: 7 }, []);

      // when
      store.apply([add("Price", 1)]);

      // then
      expect(store.getGraph().nodes.at(-1)).toEqual({ id: 7, text: "Price", parentId: 1 });
    });

    it("when undoing after a replace, then each undo restores the loaded history, newest first, until nothing is left", () => {
      // given
      const store = storeWithFiveNodes();
      store.replace(productWithSize, [EMPTY_GRAPH, productOnly]);

      // when
      store.apply([undo]);

      // then
      expect(store.getGraph()).toBe(productOnly);

      // when
      store.apply([undo]);

      // then
      expect(store.getGraph()).toBe(EMPTY_GRAPH);

      // when
      const result = store.apply([undo]);

      // then
      expect(result).toEqual({ ok: false, failure: { code: "nothing-to-undo" } });
    });
  });

  describe("Map changes are observable", () => {
    it("when an utterance is applied, then every observer receives the new state", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());
      const first = vi.fn();
      const second = vi.fn();
      store.subscribe(first);
      store.subscribe(second);

      // when
      store.apply([add("Product")]);

      // then
      expect(first).toHaveBeenCalledExactlyOnceWith(store.getState());
      expect(second).toHaveBeenCalledExactlyOnceWith(store.getState());
    });

    it("when an utterance is undone, then observers receive the restored state", () => {
      // given
      const store = storeWithFiveNodes();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.apply([undo]);

      // then
      expect(listener).toHaveBeenCalledExactlyOnceWith(store.getState());
    });

    it("when undo is followed by other operations, then observers receive only the final state", () => {
      // given
      const store = storeWithFiveNodes();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.apply([undo, add("Price", 2)]);

      // then
      expect(listener).toHaveBeenCalledExactlyOnceWith(store.getState());
    });

    it("when a request is rejected, then observers are not notified", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.apply([add("Discount", 9)]);
      store.apply([undo]);

      // then
      expect(listener).not.toHaveBeenCalled();
    });

    it("when the state is replaced, then observers receive the loaded state", () => {
      // given
      const store = storeWithFiveNodes();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.replace(productWithSize, []);

      // then
      expect(listener).toHaveBeenCalledExactlyOnceWith({ graph: productWithSize });
    });

    it("when an observer unsubscribes, then it is no longer notified", () => {
      // given
      const store = new GraphStore(new InMemoryMapStorage());
      const listener = vi.fn();
      const unsubscribe = store.subscribe(listener);
      unsubscribe();

      // when
      store.apply([add("Product")]);

      // then
      expect(listener).not.toHaveBeenCalled();
    });
  });
});

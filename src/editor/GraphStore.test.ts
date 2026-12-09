import { describe, expect, it, vi } from "vitest";
import { EMPTY_GRAPH, type Graph } from "../domain/Graph";
import type { Operation } from "../domain/Operation";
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
  const store = new GraphStore();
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
      const store = new GraphStore();

      // when
      const graph = store.getGraph();

      // then
      expect(graph).toEqual(EMPTY_GRAPH);
    });
  });

  describe("Store can start from a given state", () => {
    it("when created with a map, then the map is that map", () => {
      // given
      const store = new GraphStore(productWithSize);

      // when
      const graph = store.getGraph();

      // then
      expect(graph).toEqual(productWithSize);
    });

    it("when created with a history and the utterance is an undo, then the map goes back to the last map of the history", () => {
      // given
      const store = new GraphStore(productWithSize, [productOnly]);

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
      const store = new GraphStore();

      // when
      const result = store.apply([add("Product")]);

      // then
      expect(result.ok).toBe(true);
      expect(store.getGraph().nodes).toEqual([{ id: 1, text: "Product" }]);
    });

    it("when the operations are rejected, then the map is unchanged and the rejection is returned", () => {
      // given
      const store = storeWithFiveNodes();
      const before = store.getGraph();

      // when
      const result = store.apply([add("Discount", 9)]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "missing-node", nodeId: 9 } });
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
      const store = new GraphStore(productWithSize, [productOnly]);
      store.apply([undo]);

      // when
      const result = store.apply([undo]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "nothing-to-undo" } });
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
      expect(result).toEqual({ ok: false, rejection: { code: "undo-not-first" } });
      expect(store.getGraph()).toBe(before);
    });

    it("when undo comes twice in one utterance, then it is rejected", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      const result = store.apply([undo, undo]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "undo-not-first" } });
    });

    it("when there is nothing to undo, then it is rejected and the map is unchanged", () => {
      // given
      const store = new GraphStore();

      // when
      const result = store.apply([undo]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "nothing-to-undo" } });
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });

    it("when there is nothing to undo before other operations, then it is rejected", () => {
      // given
      const store = new GraphStore();

      // when
      const result = store.apply([undo, add("Product")]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "nothing-to-undo" } });
      expect(store.getGraph()).toEqual(EMPTY_GRAPH);
    });

    it("when the operations after undo fail, then the undo is not applied either", () => {
      // given
      const store = storeWithFiveNodes();
      const before = store.getGraph();

      // when
      const result = store.apply([undo, add("Price", 9)]);

      // then
      expect(result).toEqual({ ok: false, rejection: { code: "missing-node", nodeId: 9 } });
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
      const store = new GraphStore();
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
    it("when the state is replaced, then the map and history are the given ones and the map counts as saved", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      store.replace(productWithSize, [EMPTY_GRAPH, productOnly]);

      // then
      expect(store.getState()).toEqual({ graph: productWithSize, hasUnsavedChanges: false });
      expect(store.getHistory()).toEqual([EMPTY_GRAPH, productOnly]);
    });

    it("when a node is added after a replace, then it is labeled from the loaded next label", () => {
      // given
      const store = new GraphStore();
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
      expect(result).toEqual({ ok: false, rejection: { code: "nothing-to-undo" } });
    });
  });

  describe("Unsaved changes are tracked", () => {
    it("when the store starts, then its map counts as saved", () => {
      // given
      const store = new GraphStore(productWithSize);

      // when
      const state = store.getState();

      // then
      expect(state).toEqual({ graph: productWithSize, hasUnsavedChanges: false });
    });

    it("when an utterance is applied, then the map has unsaved changes", () => {
      // given
      const store = new GraphStore();

      // when
      store.apply([add("Product")]);

      // then
      expect(store.getState()).toEqual({ graph: store.getGraph(), hasUnsavedChanges: true });
    });

    it("when the map is marked saved, then it has no unsaved changes", () => {
      // given
      const store = storeWithFiveNodes();

      // when
      store.markSaved(store.getGraph());

      // then
      expect(store.getState()).toEqual({ graph: store.getGraph(), hasUnsavedChanges: false });
    });

    it("when the map changed after the saved map was captured, then it still has unsaved changes", () => {
      // given
      const store = storeWithFiveNodes();
      const captured = store.getGraph();
      store.apply([add("Discount", 1)]);

      // when
      store.markSaved(captured);

      // then
      expect(store.getState()).toEqual({ graph: store.getGraph(), hasUnsavedChanges: true });
    });

    it("when an utterance after a save is undone, then the map has no unsaved changes", () => {
      // given
      const store = storeWithFiveNodes();
      const saved = store.getGraph();
      store.markSaved(saved);
      store.apply([add("Discount", 1)]);

      // when
      store.apply([undo]);

      // then
      expect(store.getState()).toEqual({ graph: saved, hasUnsavedChanges: false });
    });

    it("when an utterance after a save is rejected, then the map has no unsaved changes", () => {
      // given
      const store = storeWithFiveNodes();
      const saved = store.getGraph();
      store.markSaved(saved);

      // when
      store.apply([add("Discount", 9)]);

      // then
      expect(store.getState()).toEqual({ graph: saved, hasUnsavedChanges: false });
    });
  });

  describe("Map changes are observable", () => {
    it("when an utterance is applied, then every observer receives the new state", () => {
      // given
      const store = new GraphStore();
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
      const store = new GraphStore();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.apply([add("Discount", 9)]);
      store.apply([undo]);

      // then
      expect(listener).not.toHaveBeenCalled();
    });

    it("when the map is marked saved, then observers receive the saved state", () => {
      // given
      const store = storeWithFiveNodes();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.markSaved(store.getGraph());

      // then
      expect(listener).toHaveBeenCalledExactlyOnceWith({ graph: store.getGraph(), hasUnsavedChanges: false });
    });

    it("when the state is replaced, then observers receive the loaded state", () => {
      // given
      const store = storeWithFiveNodes();
      const listener = vi.fn();
      store.subscribe(listener);

      // when
      store.replace(productWithSize, []);

      // then
      expect(listener).toHaveBeenCalledExactlyOnceWith({ graph: productWithSize, hasUnsavedChanges: false });
    });

    it("when an observer unsubscribes, then it is no longer notified", () => {
      // given
      const store = new GraphStore();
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

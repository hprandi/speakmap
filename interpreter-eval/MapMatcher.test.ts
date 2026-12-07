import { describe, expect, it } from "vitest";
import type { Graph, GraphNode } from "../src/domain/Graph";
import { MapMatcher } from "./MapMatcher";

function node(id: number, text: string, parentId?: number): GraphNode {
  return parentId === undefined ? { id, text } : { id, text, parentId };
}

function graph(...nodes: GraphNode[]): Graph {
  return { nodes, focusId: nodes.at(-1)?.id, nextId: Math.max(0, ...nodes.map((each) => each.id)) + 1 };
}

describe("MapMatcher", () => {
  const matcher = new MapMatcher();

  describe("A run passes when the map matches the expected map", () => {
    it("when the run adds the same nodes with other ids, then it matches", () => {
      // given
      const expected = graph(node(1, "Construção"), node(2, "Grande", 1), node(3, "Pequena", 1));
      const actual = graph(node(1, "Construção"), node(3, "Pequena", 1), node(4, "Grande", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when an undo gave the new nodes the ids of removed ones in another order, then it matches", () => {
      // given
      const expected = graph(node(1, "Construção"), node(2, "Grande", 1), node(3, "Pequena", 1));
      const actual = graph(node(1, "Construção"), node(2, "Pequena", 1), node(3, "Grande", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when a node is under another parent, then it does not match", () => {
      // given
      const start = [node(1, "Construção"), node(2, "Tamanho", 1), node(4, "Pequena", 2)];
      const expected = graph(...start, node(5, "Civil", 1));
      const actual = graph(...start, node(5, "Civil", 4));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });

    it("when the run adds an extra node, then it does not match", () => {
      // given
      const expected = graph(node(1, "Construção"), node(2, "Grande", 1), node(3, "Pequena", 1));
      const actual = graph(node(1, "Construção"), node(2, "Tamanho", 1), node(3, "Grande", 1), node(4, "Pequena", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });

    it("when the run misses a node, then it does not match", () => {
      // given
      const expected = graph(node(1, "Construção"), node(2, "Grande", 1), node(3, "Pequena", 1));
      const actual = graph(node(1, "Construção"), node(2, "Grande", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });

    it("when a new node is under another new node, then it matches by its new parent", () => {
      // given
      const expected = graph(node(1, "Construção"), node(10, "Rural", 1), node(11, "Animal", 10));
      const actual = graph(node(1, "Construção"), node(2, "Rural", 1), node(3, "Animal", 2));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when two siblings share a text, then each is matched by its own children", () => {
      // given
      const expected = graph(node(1, "Mapa"), node(2, "Item", 1), node(3, "A", 2), node(4, "Item", 1), node(5, "B", 4));
      const actual = graph(node(1, "Mapa"), node(2, "Item", 1), node(3, "B", 2), node(4, "Item", 1), node(5, "A", 4));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when two siblings share a text but their children differ, then it does not match", () => {
      // given
      const expected = graph(node(1, "Mapa"), node(2, "Item", 1), node(3, "A", 2), node(4, "Item", 1), node(5, "B", 4));
      const actual = graph(node(1, "Mapa"), node(2, "Item", 1), node(3, "A", 2), node(4, "Item", 1), node(5, "A", 4));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });

    it("when an existing node should have been renamed and was not, then it does not match", () => {
      // given
      const expected = graph(node(1, "Construção"), node(15, "Teste", 1));
      const actual = graph(node(1, "Construção"), node(15, "Internacional", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });

    it("when both maps are empty, then it matches", () => {
      // given
      const expected: Graph = { nodes: [], nextId: 10 };
      const actual: Graph = { nodes: [], nextId: 10 };

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when only the focus differs, then it matches", () => {
      // given
      const expected: Graph = { nodes: [node(1, "Construção"), node(2, "Custo", 1)], focusId: 1, nextId: 3 };
      const actual: Graph = { nodes: [node(1, "Construção"), node(2, "Custo", 1)], focusId: 2, nextId: 3 };

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });
  });

  describe("Texts are compared loosely", () => {
    it("when texts differ only in case, accents and spaces at the ends, then they match", () => {
      // given
      const expected = graph(node(1, "Construção"), node(6, "Exército", 1));
      const actual = graph(node(1, "construcao"), node(6, "  EXERCITO ", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(true);
    });

    it("when texts have different words, then they do not match", () => {
      // given
      const expected = graph(node(1, "Construção"), node(6, "Exército", 1));
      const actual = graph(node(1, "Construção"), node(6, "Do exército", 1));

      // when
      const matches = matcher.matches(actual, expected);

      // then
      expect(matches).toBe(false);
    });
  });
});

import { describe, expect, it } from "vitest";
import { EMPTY_GRAPH, type Graph } from "../domain/Graph";
import type { ImportMapFailure } from "../domain/ImportMapFailure";
import { MapFileCodec, type DecodeResult } from "./MapFileCodec";

const codec = new MapFileCodec();

function graphWithNodes(count: number): Graph {
  const nodes = Array.from({ length: count }, (_, index) =>
    index === 0 ? { id: 1, text: "Node 1" } : { id: index + 1, text: `Node ${index + 1}`, parentId: 1 },
  );
  return count === 0 ? EMPTY_GRAPH : { nodes, focusId: count, nextId: count + 1 };
}

function historyOf(length: number): Graph[] {
  return Array.from({ length }, (_, index) => graphWithNodes(index));
}

function fileText(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: "speakmap-map",
    version: 1,
    savedAt: "2026-12-08T14:30:00.000Z",
    map: threeNodes,
    history: [EMPTY_GRAPH, graphWithNodes(1)],
    ...overrides,
  });
}

function rejectedWith(failure: ImportMapFailure): DecodeResult {
  return { ok: false, failure };
}

const threeNodes: Graph = {
  nodes: [
    { id: 1, text: "Product" },
    { id: 2, text: "Pricing", parentId: 1 },
    { id: 5, text: "Audience", parentId: 1 },
  ],
  focusId: 2,
  nextId: 7,
};

describe("MapFileCodec", () => {
  describe("Saved file holds the map and recent history", () => {
    it("when a map is encoded, then the file names its format, version and save time", () => {
      // given
      const savedAt = new Date("2026-12-08T14:30:00.000Z");

      // when
      const text = codec.encode(threeNodes, [], savedAt);

      // then
      expect(JSON.parse(text)).toMatchObject({
        format: "speakmap-map",
        version: 1,
        savedAt: "2026-12-08T14:30:00.000Z",
        map: threeNodes,
      });
    });

    it("when a map with a long history is encoded, then the file holds the 10 most recent entries, oldest first", () => {
      // given
      const history = historyOf(25);

      // when
      const text = codec.encode(threeNodes, history, new Date());

      // then
      expect(JSON.parse(text).history).toEqual(history.slice(15));
    });

    it("when a map with a short history is encoded, then the file holds every entry", () => {
      // given
      const history = historyOf(3);

      // when
      const text = codec.encode(threeNodes, history, new Date());

      // then
      expect(JSON.parse(text).history).toEqual(history);
    });

    it("when an encoded file is decoded, then the map and history come back unchanged", () => {
      // given
      const history = historyOf(4);
      const text = codec.encode(threeNodes, history, new Date());

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual({ ok: true, graph: threeNodes, history });
    });
  });

  describe("Invalid files are rejected", () => {
    it("when the file is not JSON, then it is rejected", () => {
      // when
      const result = codec.decode("not json {");

      // then
      expect(result).toEqual(rejectedWith({ code: "invalid-json" }));
    });

    it("when the file has another format, then it is rejected", () => {
      // given
      const text = JSON.stringify({ entries: [] });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "not-a-map-file" }));
    });

    it("when the file is of a newer version, then it is rejected", () => {
      // given
      const text = fileText({ version: 2 });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "newer-version" }));
    });

    it("when a node text is not a string, then it is rejected", () => {
      // given
      const text = fileText({ map: { ...threeNodes, nodes: [{ id: 1, text: 42 }] } });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "wrong-field-types" }));
    });

    it("when a label is not a positive integer, then it is rejected", () => {
      // given
      const text = fileText({ map: { nodes: [{ id: 1.5, text: "Product" }], nextId: 2 } });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "wrong-field-types" }));
    });

    it("when the history is not a list, then it is rejected", () => {
      // given
      const text = fileText({ history: threeNodes });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "wrong-field-types" }));
    });

    it("when the map has a node under a missing parent, then it is rejected", () => {
      // given
      const text = fileText({
        map: { nodes: [{ id: 1, text: "Product" }, { id: 2, text: "Pricing", parentId: 9 }], nextId: 3 },
      });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "missing-node", nodeId: 9 }));
    });

    it("when the map repeats a label, then it is rejected", () => {
      // given
      const text = fileText({
        map: {
          nodes: [
            { id: 1, text: "Product" },
            { id: 3, text: "Pricing", parentId: 1 },
            { id: 3, text: "Audience", parentId: 1 },
          ],
          nextId: 4,
        },
      });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "repeated-label", nodeId: 3 }));
    });

    it("when the next label is not above every label, then it is rejected", () => {
      // given
      const text = fileText({ map: { ...graphWithNodes(5), nextId: 4 } });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "next-label-not-above", nextId: 4, highest: 5 }));
    });

    it("when a history entry breaks a rule, then it is rejected naming the entry", () => {
      // given
      const twoRoots: Graph = {
        nodes: [
          { id: 1, text: "Product" },
          { id: 4, text: "Pricing" },
        ],
        nextId: 5,
      };
      const text = fileText({ history: [EMPTY_GRAPH, twoRoots] });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual(rejectedWith({ code: "invalid-history-entry", entry: 2, failure: { code: "multiple-roots", nodeIds: [1, 4] } }));
    });

    it("when a valid file has more than 10 history entries, then every entry is kept", () => {
      // given
      const history = historyOf(12);
      const text = fileText({ history });

      // when
      const result = codec.decode(text);

      // then
      expect(result).toEqual({ ok: true, graph: threeNodes, history });
    });
  });
});

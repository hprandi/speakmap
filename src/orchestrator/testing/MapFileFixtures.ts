import type { Graph } from "../../domain/Graph";
import { MapFileCodec } from "../../editor/MapFileCodec";

export const loadedMap: Graph = {
  nodes: [
    { id: 1, text: "Business" },
    { id: 3, text: "Pricing", parentId: 1 },
  ],
  focusId: 3,
  nextId: 7,
};

export const loadedHistory: Graph[] = [{ nodes: [{ id: 1, text: "Business" }], focusId: 1, nextId: 2 }];

export const validFile = new MapFileCodec().encode(loadedMap, loadedHistory, new Date("2026-12-08T14:30:00.000Z"));

export const fileWithMissingParent = JSON.stringify({
  format: "speakmap-map",
  version: 1,
  savedAt: "2026-12-08T14:30:00.000Z",
  map: {
    nodes: [
      { id: 1, text: "Business" },
      { id: 2, text: "Pricing", parentId: 9 },
    ],
    nextId: 3,
  },
  history: [],
});

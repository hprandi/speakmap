import { describe, expect, it } from "vitest";
import type { Graph } from "../../domain/Graph";
import { DEFAULT_NODE_SIZE, QuadrantLayout, type NodePlacement, type NodeSize } from "./QuadrantLayout";

const layout = new QuadrantLayout();
const SIZE: NodeSize = { width: 100, height: 30 };

type NodeLine = readonly [id: number, text: string, parentId?: number];

function graphOf(...lines: NodeLine[]): Graph {
  const nodes = lines.map(([id, text, parentId]) => ({ id, text, parentId }));
  return { nodes, focusId: nodes.at(-1)?.id, nextId: Math.max(...nodes.map((node) => node.id)) + 1 };
}

function withChild(graph: Graph, line: NodeLine): Graph {
  return graphOf(...graph.nodes.map((node): NodeLine => [node.id, node.text, node.parentId]), line);
}

function sizesOf(graph: Graph, size: NodeSize = SIZE): Map<number, NodeSize> {
  return new Map(graph.nodes.map((node) => [node.id, size]));
}

function at(placements: ReadonlyMap<number, NodePlacement>, id: number): NodePlacement {
  expect(placements.has(id), `node ${id} is placed`).toBe(true);
  return placements.get(id)!;
}

function rightOfRoot(placement: NodePlacement): boolean {
  return placement.x > SIZE.width / 2;
}

function leftOfRoot(placement: NodePlacement): boolean {
  return placement.x + SIZE.width < -SIZE.width / 2;
}

function aboveCenterLine(placement: NodePlacement): boolean {
  return placement.y + SIZE.height <= 0;
}

function belowCenterLine(placement: NodePlacement): boolean {
  return placement.y >= 0;
}

const fourBranches = graphOf(
  [1, "Product"],
  [2, "Price", 1],
  [3, "Audience", 1],
  [4, "Channel", 1],
  [5, "Competition", 1],
);

describe("QuadrantLayout", () => {
  describe("Map grows around the root", () => {
    it("when the map has only the root, then the root is centered on the origin", () => {
      // given
      const graph = graphOf([1, "Product"]);

      // when
      const placements = layout.place(graph, sizesOf(graph));

      // then
      expect(at(placements, 1)).toEqual({ x: -50, y: -15, side: "root" });
    });

    it("when the root has four children, then they take the quadrants clockwise from one o'clock", () => {
      // when
      const placements = layout.place(fourBranches, sizesOf(fourBranches));

      // then
      const price = at(placements, 2);
      const audience = at(placements, 3);
      const channel = at(placements, 4);
      const competition = at(placements, 5);
      expect([rightOfRoot(price), aboveCenterLine(price)]).toEqual([true, true]);
      expect([rightOfRoot(audience), belowCenterLine(audience)]).toEqual([true, true]);
      expect([leftOfRoot(channel), belowCenterLine(channel)]).toEqual([true, true]);
      expect([leftOfRoot(competition), aboveCenterLine(competition)]).toEqual([true, true]);
      expect([price.side, audience.side, channel.side, competition.side]).toEqual(["right", "right", "left", "left"]);
    });

    it("when a fifth child is added, then it is right of the root, above the first child and its descendants", () => {
      // given
      const graph = graphOf(
        [1, "Product"],
        [2, "Price", 1],
        [3, "Audience", 1],
        [4, "Channel", 1],
        [5, "Competition", 1],
        [6, "High", 2],
        [7, "Low", 2],
        [8, "Deadline", 1],
      );

      // when
      const placements = layout.place(graph, sizesOf(graph));

      // then
      const deadline = at(placements, 8);
      const highestOfPrice = Math.min(at(placements, 2).y, at(placements, 6).y, at(placements, 7).y);
      expect(rightOfRoot(deadline)).toBe(true);
      expect(deadline.y + SIZE.height).toBeLessThanOrEqual(highestOfPrice);
    });

    it("when a node has children, then they are one column farther from the root on its side", () => {
      // given
      const graph = withChild(withChild(fourBranches, [6, "High", 2]), [7, "Physical store", 4]);

      // when
      const placements = layout.place(graph, sizesOf(graph));

      // then
      expect(at(placements, 6).x).toBeGreaterThan(at(placements, 2).x + SIZE.width);
      expect(at(placements, 7).x + SIZE.width).toBeLessThan(at(placements, 4).x);
    });

    it("when siblings are above the center line, then each later one is farther from it", () => {
      // given
      const graph = graphOf([1, "Product"], [2, "Price", 1], [3, "High", 2], [4, "Low", 2], [5, "Medium", 2]);

      // when
      const placements = layout.place(graph, sizesOf(graph));

      // then
      const high = at(placements, 3);
      const low = at(placements, 4);
      const medium = at(placements, 5);
      expect(high.y).toBe(at(placements, 2).y);
      expect(low.y + SIZE.height).toBeLessThanOrEqual(high.y);
      expect(medium.y + SIZE.height).toBeLessThanOrEqual(low.y);
    });

    it("when a branch is below the center line, then its first child is level with it and the next one below", () => {
      // given
      const graph = withChild(withChild(fourBranches, [6, "Young people", 3]), [7, "Families", 3]);

      // when
      const placements = layout.place(graph, sizesOf(graph));

      // then
      const audience = at(placements, 3);
      const youngPeople = at(placements, 6);
      const families = at(placements, 7);
      expect(youngPeople.y).toBe(audience.y);
      expect(families.y).toBeGreaterThanOrEqual(youngPeople.y + SIZE.height);
    });

    it("when a node has no measured size, then it is placed with the default size", () => {
      // given
      const graph = graphOf([1, "Product"], [2, "Price", 1]);

      // when
      const placements = layout.place(graph, new Map());

      // then
      expect(at(placements, 1)).toEqual({
        x: -DEFAULT_NODE_SIZE.width / 2,
        y: -DEFAULT_NODE_SIZE.height / 2,
        side: "root",
      });
      expect(at(placements, 2).x).toBeGreaterThan(DEFAULT_NODE_SIZE.width / 2);
    });

    it("when a parent is taller than its child, then the next node of the quadrant starts past the parent", () => {
      // given
      const graph = graphOf(
        [1, "Product"],
        [2, "Audience", 1],
        [3, "Young people", 2],
        [4, "Channel", 1],
        [5, "Deadline", 1],
        [6, "Competition", 1],
        [7, "Price", 1],
      );
      const sizes = sizesOf(graph);
      sizes.set(2, { width: 100, height: 120 });

      // when
      const placements = layout.place(graph, sizes);

      // then
      const audience = at(placements, 2);
      const price = at(placements, 7);
      expect(price.y + SIZE.height).toBeLessThanOrEqual(audience.y);
    });
  });

  describe("Map stays stable", () => {
    it("when a node is added in another quadrant, then the nodes of the other quadrants stay", () => {
      // given
      const before = withChild(withChild(fourBranches, [6, "Young people", 3]), [7, "Families", 3]);
      const beforePlacements = layout.place(before, sizesOf(before));
      const after = withChild(before, [8, "Online", 4]);

      // when
      const afterPlacements = layout.place(after, sizesOf(after));

      // then
      for (const id of [1, 2, 3, 5, 6, 7]) expect(at(afterPlacements, id)).toEqual(at(beforePlacements, id));
    });

    it("when a child is added under a branch, then the nodes before it stay", () => {
      // given
      const before = graphOf([1, "Product"], [2, "Price", 1], [3, "High", 2], [4, "Low", 2]);
      const beforePlacements = layout.place(before, sizesOf(before));
      const after = withChild(before, [5, "Medium", 2]);

      // when
      const afterPlacements = layout.place(after, sizesOf(after));

      // then
      for (const id of [1, 2, 3, 4]) expect(at(afterPlacements, id)).toEqual(at(beforePlacements, id));
    });

    it("when a child is added under the first branch, then the fifth branch only moves away from the center line", () => {
      // given
      const before = withChild(withChild(fourBranches, [6, "High", 2]), [7, "Deadline", 1]);
      const beforePlacements = layout.place(before, sizesOf(before));
      const after = withChild(before, [8, "Low", 2]);

      // when
      const afterPlacements = layout.place(after, sizesOf(after));

      // then
      const deadlineBefore = at(beforePlacements, 7);
      const deadlineAfter = at(afterPlacements, 7);
      expect(deadlineAfter.x).toBe(deadlineBefore.x);
      expect(deadlineAfter.y).toBeLessThan(deadlineBefore.y);
    });

    it("when a branch of the root is added, then no node that was on the map moves", () => {
      // given
      const before = graphOf([1, "Product"], [2, "Price", 1], [3, "Audience", 1], [4, "Channel", 1], [5, "High", 2]);
      const beforePlacements = layout.place(before, sizesOf(before));
      const after = withChild(before, [6, "Competition", 1]);

      // when
      const afterPlacements = layout.place(after, sizesOf(after));

      // then
      for (const id of [1, 2, 3, 4, 5]) expect(at(afterPlacements, id)).toEqual(at(beforePlacements, id));
    });
  });
});

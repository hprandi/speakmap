import type { Graph, GraphNode } from "../../domain/Graph";

export type NodeSize = { readonly width: number; readonly height: number };
export type NodeSide = "root" | "right" | "left";
export type NodePlacement = { readonly x: number; readonly y: number; readonly side: NodeSide };

type Quadrant = { readonly side: "right" | "left"; readonly vertical: "up" | "down" };

export const DEFAULT_NODE_SIZE: NodeSize = { width: 160, height: 36 };

const QUADRANTS_CLOCKWISE_FROM_ONE_O_CLOCK: readonly Quadrant[] = [
  { side: "right", vertical: "up" },
  { side: "right", vertical: "down" },
  { side: "left", vertical: "down" },
  { side: "left", vertical: "up" },
];

const HORIZONTAL_GAP = 56;
const VERTICAL_GAP = 10;
const BRANCH_GAP = 14;

export class QuadrantLayout {
  place(graph: Graph, sizes: ReadonlyMap<number, NodeSize>): ReadonlyMap<number, NodePlacement> {
    const placements = new Map<number, NodePlacement>();
    const root = graph.nodes.find((node) => node.parentId === undefined);
    if (root === undefined) return placements;

    const childrenOf = groupChildren(graph.nodes);
    const sizeOf = (id: number) => sizes.get(id) ?? DEFAULT_NODE_SIZE;
    const rootSize = sizeOf(root.id);
    placements.set(root.id, { x: -rootSize.width / 2, y: -rootSize.height / 2, side: "root" });

    const nextAlongByQuadrant = new Map<Quadrant, number>(
      QUADRANTS_CLOCKWISE_FROM_ONE_O_CLOCK.map((quadrant) => [quadrant, VERTICAL_GAP / 2]),
    );

    (childrenOf.get(root.id) ?? []).forEach((branch, index) => {
      const quadrant = QUADRANTS_CLOCKWISE_FROM_ONE_O_CLOCK[index % QUADRANTS_CLOCKWISE_FROM_ONE_O_CLOCK.length];
      let nextAlong = nextAlongByQuadrant.get(quadrant)!;

      const placeSubtree = (node: GraphNode, outward: number) => {
        const size = sizeOf(node.id);
        const along = nextAlong;
        placements.set(node.id, mirrorInto(quadrant, outward, along, size));

        const children = childrenOf.get(node.id) ?? [];
        for (const child of children) placeSubtree(child, outward + size.width + HORIZONTAL_GAP);
        nextAlong = children.length === 0 ? along + size.height + VERTICAL_GAP : Math.max(nextAlong, along + size.height + VERTICAL_GAP);
      };

      placeSubtree(branch, rootSize.width / 2 + HORIZONTAL_GAP);
      nextAlongByQuadrant.set(quadrant, nextAlong + BRANCH_GAP);
    });

    return placements;
  }
}

function groupChildren(nodes: readonly GraphNode[]): Map<number, GraphNode[]> {
  const childrenOf = new Map<number, GraphNode[]>();
  for (const node of nodes) {
    if (node.parentId === undefined) continue;
    const siblings = childrenOf.get(node.parentId) ?? [];
    siblings.push(node);
    childrenOf.set(node.parentId, siblings);
  }
  return childrenOf;
}

/** `outward` is the distance from the root's edge, `along` the distance from its center line. */
function mirrorInto(quadrant: Quadrant, outward: number, along: number, size: NodeSize): NodePlacement {
  const x = quadrant.side === "right" ? outward : -outward - size.width;
  const y = quadrant.vertical === "down" ? along : -along - size.height;
  return { x, y, side: quadrant.side };
}

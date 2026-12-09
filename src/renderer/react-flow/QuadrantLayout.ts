import type { Graph, GraphNode } from "../../domain/Graph";

export type NodeSize = { readonly width: number; readonly height: number };
export type NodeSide = "root" | "right" | "left";
export type NodePlacement = { readonly x: number; readonly y: number; readonly side: NodeSide };

type Quadrant = { readonly side: "right" | "left"; readonly vertical: "up" | "down" };

type Cell = { readonly column: number; readonly row: number };

export const DEFAULT_NODE_SIZE: NodeSize = { width: 160, height: 36 };

const QUADRANTS: readonly Quadrant[] = [
  { side: "right", vertical: "up" },
  { side: "right", vertical: "down" },
  { side: "left", vertical: "down" },
  { side: "left", vertical: "up" },
];

const HORIZONTAL_GAP = 56;
const VERTICAL_GAP = 10;
const BRANCH_GAP = 14;

/**
 * Lays the map out around the root, as if on a grid:
 * 1. Index the graph as a tree: the children of each node, in order, and the measured size of each node.
 * 2. Center the root on the origin.
 * 3. Deal the root's branches into the quadrants, clockwise from one o'clock.
 * 4. In each quadrant, give every node a cell, as if the quadrant grew right and down:
 *    a. Column: a branch goes just beyond the root, and a child just beyond its parent's width.
 *    b. Row: a node takes the next free row, and its first child shares that row.
 *       Once a node and its descendants are placed, the next free row is below the lowest of them,
 *       so a row counts as taken across all columns. Branches of the root get extra space between them.
 *    Rows and columns are distances in pixels, from the root's center line and from its center.
 * 5. Mirror each cell into its real quadrant, which gives the node's placement.
 * A node only depends on the nodes before it in its quadrant, so adding a node never moves the ones before it.
 */
export class QuadrantLayout {
  place(graph: Graph, sizes: ReadonlyMap<number, NodeSize>): ReadonlyMap<number, NodePlacement> {
    const tree = MeasuredTree.from(graph, sizes);
    if (tree === undefined) return new Map();

    const rootPlacement = centeredOnOrigin(tree.sizeOf(tree.root.id));
    const branchesByQuadrant = dealIntoQuadrants(tree.branches());
    const cellsByQuadrant = mapValues(branchesByQuadrant, (branches) => assignCells(branches, tree));
    const placements = mirrorIntoQuadrants(cellsByQuadrant, tree);

    return new Map([[tree.root.id, rootPlacement], ...placements]);
  }
}

class MeasuredTree {
  readonly root: GraphNode;
  private readonly children = new Map<number, GraphNode[]>();
  private readonly sizes: ReadonlyMap<number, NodeSize>;

  static from(graph: Graph, sizes: ReadonlyMap<number, NodeSize>): MeasuredTree | undefined {
    const root = graph.nodes.find((node) => node.parentId === undefined);
    return root === undefined ? undefined : new MeasuredTree(root, graph.nodes, sizes);
  }

  private constructor(root: GraphNode, nodes: readonly GraphNode[], sizes: ReadonlyMap<number, NodeSize>) {
    this.root = root;
    this.sizes = sizes;
    for (const node of nodes) {
      if (node.parentId === undefined) continue;
      const siblings = this.children.get(node.parentId) ?? [];
      siblings.push(node);
      this.children.set(node.parentId, siblings);
    }
  }

  branches(): readonly GraphNode[] {
    return this.childrenOf(this.root.id);
  }

  childrenOf(id: number): readonly GraphNode[] {
    return this.children.get(id) ?? [];
  }

  sizeOf(id: number): NodeSize {
    return this.sizes.get(id) ?? DEFAULT_NODE_SIZE;
  }
}

function centeredOnOrigin(size: NodeSize): NodePlacement {
  return { x: -size.width / 2, y: -size.height / 2, side: "root" };
}

function dealIntoQuadrants(branches: readonly GraphNode[]): Map<Quadrant, GraphNode[]> {
  const branchesByQuadrant = new Map<Quadrant, GraphNode[]>();
  branches.forEach((branch, index) => {
    const quadrant = QUADRANTS[index % QUADRANTS.length];
    branchesByQuadrant.set(quadrant, [...(branchesByQuadrant.get(quadrant) ?? []), branch]);
  });
  return branchesByQuadrant;
}

function assignCells(branches: readonly GraphNode[], tree: MeasuredTree): Map<number, Cell> {
  const rootSize = tree.sizeOf(tree.root.id);
  const rootColumn = -rootSize.width / 2;
  const branchesColumn = columnBeyond(rootColumn, rootSize);

  const cells = new Map<number, Cell>();
  let nextFreeRow = VERTICAL_GAP / 2;
  for (const branch of branches) {
    nextFreeRow = assignSubtreeCells(branch, branchesColumn, nextFreeRow, tree, cells) + BRANCH_GAP;
  }
  return cells;
}

function assignSubtreeCells(
  node: GraphNode,
  column: number,
  row: number,
  tree: MeasuredTree,
  cells: Map<number, Cell>,
): number {
  cells.set(node.id, { column, row });

  const size = tree.sizeOf(node.id);
  const childrenColumn = columnBeyond(column, size);
  let nextFreeRow = row;
  for (const child of tree.childrenOf(node.id)) {
    nextFreeRow = assignSubtreeCells(child, childrenColumn, nextFreeRow, tree, cells);
  }
  return lowerOf(nextFreeRow, rowBelow(row, size));
}

function columnBeyond(column: number, size: NodeSize): number {
  return column + size.width + HORIZONTAL_GAP;
}

function rowBelow(row: number, size: NodeSize): number {
  return row + size.height + VERTICAL_GAP;
}

function lowerOf(row: number, otherRow: number): number {
  return Math.max(row, otherRow);
}

function mirrorIntoQuadrants(
  cellsByQuadrant: ReadonlyMap<Quadrant, ReadonlyMap<number, Cell>>,
  tree: MeasuredTree,
): Map<number, NodePlacement> {
  const placements = new Map<number, NodePlacement>();
  for (const [quadrant, cells] of cellsByQuadrant) {
    for (const [id, cell] of cells) {
      placements.set(id, mirrorInto(quadrant, cell, tree.sizeOf(id)));
    }
  }
  return placements;
}

function mirrorInto(quadrant: Quadrant, cell: Cell, size: NodeSize): NodePlacement {
  const x = quadrant.side === "right" ? cell.column : -cell.column - size.width;
  const y = quadrant.vertical === "down" ? cell.row : -cell.row - size.height;
  return { x, y, side: quadrant.side };
}

function mapValues<K, V, R>(map: ReadonlyMap<K, V>, transform: (value: V) => R): Map<K, R> {
  return new Map([...map].map(([key, value]) => [key, transform(value)]));
}

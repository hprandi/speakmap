import type { Graph, GraphNode } from "../src/domain/Graph";

type Tree = {
  readonly text: string;
  readonly children: readonly Tree[];
};

export class MapMatcher {
  matches(actual: Graph, expected: Graph): boolean {
    return this.forestsMatch(toForest(actual), toForest(expected));
  }

  private forestsMatch(actual: readonly Tree[], expected: readonly Tree[]): boolean {
    if (actual.length !== expected.length) return false;
    const [first, ...rest] = expected;
    if (first === undefined) return true;

    return actual.some(
      (candidate, index) =>
        this.treesMatch(candidate, first) && this.forestsMatch(actual.toSpliced(index, 1), rest),
    );
  }

  private treesMatch(actual: Tree, expected: Tree): boolean {
    return actual.text === expected.text && this.forestsMatch(actual.children, expected.children);
  }
}

function toForest(graph: Graph): Tree[] {
  const childrenByParent = new Map<number | undefined, GraphNode[]>();
  for (const node of graph.nodes) {
    childrenByParent.set(node.parentId, [...(childrenByParent.get(node.parentId) ?? []), node]);
  }

  const toTree = (node: GraphNode): Tree => ({
    text: normalize(node.text),
    children: (childrenByParent.get(node.id) ?? []).map(toTree),
  });
  return (childrenByParent.get(undefined) ?? []).map(toTree);
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase().trim();
}

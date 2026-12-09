import type { Graph, GraphNode } from "../domain/Graph";
import type { InvalidMapFailure } from "../domain/InvalidMapFailure";

type IntegrityRule = (graph: Graph) => InvalidMapFailure | undefined;

export class IntegrityRules {
  private readonly rulesInReportOrder: readonly IntegrityRule[] = [
    nonEmptyTexts,
    existingParents,
    noNodeUnderItsOwnDescendant,
    singleRoot,
    existingFocus,
  ];

  validate(graph: Graph): InvalidMapFailure | undefined {
    for (const rule of this.rulesInReportOrder) {
      const violation = rule(graph);
      if (violation !== undefined) return violation;
    }
    return undefined;
  }
}

function nonEmptyTexts(graph: Graph): InvalidMapFailure | undefined {
  return graph.nodes.some((node) => node.text === "") ? { code: "empty-text" } : undefined;
}

function existingParents(graph: Graph): InvalidMapFailure | undefined {
  const ids = new Set(graph.nodes.map((node) => node.id));
  const orphan = graph.nodes.find((node) => node.parentId !== undefined && !ids.has(node.parentId));
  return orphan?.parentId === undefined ? undefined : { code: "missing-node", nodeId: orphan.parentId };
}

function noNodeUnderItsOwnDescendant(graph: Graph): InvalidMapFailure | undefined {
  const parentIds = new Map(graph.nodes.map((node) => [node.id, node.parentId]));
  const looping = graph.nodes.find((node) => isUnderItself(node, parentIds));
  return looping === undefined ? undefined : { code: "node-under-own-descendant", nodeId: looping.id };
}

function isUnderItself(node: GraphNode, parentIds: ReadonlyMap<number, number | undefined>): boolean {
  const visited = new Set<number>();
  let ancestorId = node.parentId;
  while (ancestorId !== undefined && !visited.has(ancestorId)) {
    if (ancestorId === node.id) return true;
    visited.add(ancestorId);
    ancestorId = parentIds.get(ancestorId);
  }
  return false;
}

function singleRoot(graph: Graph): InvalidMapFailure | undefined {
  const roots = graph.nodes.filter((node) => node.parentId === undefined);
  return roots.length < 2 ? undefined : { code: "multiple-roots", nodeIds: [roots[0].id, roots[1].id] };
}

function existingFocus(graph: Graph): InvalidMapFailure | undefined {
  const { focusId } = graph;
  if (focusId === undefined || graph.nodes.some((node) => node.id === focusId)) return undefined;
  return { code: "missing-node", nodeId: focusId };
}

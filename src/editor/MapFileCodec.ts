import type { Graph, GraphNode } from "../domain/Graph";
import type { MapFile } from "../domain/MapFile";
import { IntegrityRules } from "./IntegrityRules";

export type DecodeResult =
  | { readonly ok: true; readonly graph: Graph; readonly history: readonly Graph[] }
  | { readonly ok: false; readonly reason: string };

const FORMAT = "speakmap-map";
const VERSION = 1;
const SAVED_HISTORY_LENGTH = 10;

export class MapFileCodec {
  private readonly integrityRules = new IntegrityRules();

  encode(graph: Graph, history: readonly Graph[], savedAt: Date): string {
    const file: MapFile = {
      format: FORMAT,
      version: VERSION,
      savedAt: savedAt.toISOString(),
      map: graph,
      history: history.slice(-SAVED_HISTORY_LENGTH),
    };
    return JSON.stringify(file, null, 2);
  }

  decode(text: string): DecodeResult {
    let content: unknown;
    try {
      content = JSON.parse(text);
    } catch {
      return rejected("The file is not valid JSON.");
    }

    if (!isRecord(content) || content.format !== FORMAT) return rejected("The file is not a Speakmap map.");
    if (isNumber(content.version) && content.version > VERSION) {
      return rejected("The file was saved by a newer version of Speakmap.");
    }
    if (content.version !== VERSION) return rejected("The file is not a Speakmap map.");

    const { map, history } = content;
    if (!isGraph(map) || !Array.isArray(history) || !history.every(isGraph)) {
      return rejected("The file has fields of the wrong type.");
    }

    const graph = toGraph(map);
    const graphHistory = history.map(toGraph);
    const mapProblem = this.problemOf(graph);
    if (mapProblem !== undefined) return rejected(mapProblem);

    const brokenEntry = graphHistory.findIndex((entry) => this.problemOf(entry) !== undefined);
    if (brokenEntry !== -1) {
      return rejected(`History entry ${brokenEntry + 1}: ${this.problemOf(graphHistory[brokenEntry])}`);
    }

    return { ok: true, graph, history: graphHistory };
  }

  private problemOf(graph: Graph): string | undefined {
    return this.integrityRules.validate(graph) ?? repeatedLabel(graph) ?? nextLabelNotAboveLabels(graph);
  }
}

function rejected(reason: string): DecodeResult {
  return { ok: false, reason };
}

function repeatedLabel(graph: Graph): string | undefined {
  const seen = new Set<number>();
  for (const node of graph.nodes) {
    if (seen.has(node.id)) return `Label ${node.id} is used by more than one node.`;
    seen.add(node.id);
  }
  return undefined;
}

function nextLabelNotAboveLabels(graph: Graph): string | undefined {
  if (graph.nodes.length === 0) return undefined;
  const highest = Math.max(...graph.nodes.map((node) => node.id));
  return graph.nextId > highest ? undefined : `The next label ${graph.nextId} is not above the highest label ${highest}.`;
}

function toGraph(graph: Graph): Graph {
  const nodes = graph.nodes.map(toNode);
  return graph.focusId === undefined
    ? { nodes, nextId: graph.nextId }
    : { nodes, focusId: graph.focusId, nextId: graph.nextId };
}

function toNode(node: GraphNode): GraphNode {
  return node.parentId === undefined
    ? { id: node.id, text: node.text }
    : { id: node.id, text: node.text, parentId: node.parentId };
}

function isGraph(value: unknown): value is Graph {
  return (
    isRecord(value) &&
    Array.isArray(value.nodes) &&
    value.nodes.every(isNode) &&
    isLabel(value.nextId) &&
    isOptionalLabel(value.focusId)
  );
}

function isNode(value: unknown): value is GraphNode {
  return isRecord(value) && isLabel(value.id) && typeof value.text === "string" && isOptionalLabel(value.parentId);
}

function isLabel(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

function isOptionalLabel(value: unknown): boolean {
  return value === undefined || isLabel(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

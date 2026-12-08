import { z } from "zod";
import type { Graph } from "../domain/Graph";
import type { MapFile } from "../domain/MapFile";
import { IntegrityRules } from "./IntegrityRules";

export type DecodeResult =
  | { readonly ok: true; readonly graph: Graph; readonly history: readonly Graph[] }
  | { readonly ok: false; readonly reason: string };

const FORMAT = "speakmap-map";
const VERSION = 1;
const SAVED_HISTORY_LENGTH = 10;

const EnvelopeSchema = z.object({ format: z.literal(FORMAT), version: z.number() });

const LabelSchema = z.number().int().positive();

const GraphSchema = z.object({
  nodes: z.array(z.object({ id: LabelSchema, text: z.string(), parentId: LabelSchema.optional() })),
  focusId: LabelSchema.optional(),
  nextId: LabelSchema,
});

const ContentSchema = z.object({ map: GraphSchema, history: z.array(GraphSchema) });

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

    const envelope = EnvelopeSchema.safeParse(content);
    if (!envelope.success) return rejected("The file is not a Speakmap map.");
    if (envelope.data.version > VERSION) return rejected("The file was saved by a newer version of Speakmap.");
    if (envelope.data.version !== VERSION) return rejected("The file is not a Speakmap map.");

    const parsed = ContentSchema.safeParse(content);
    if (!parsed.success) return rejected("The file has fields of the wrong type.");

    const { map: graph, history } = parsed.data;
    const mapProblem = this.problemOf(graph);
    if (mapProblem !== undefined) return rejected(mapProblem);

    const brokenEntry = history.findIndex((entry) => this.problemOf(entry) !== undefined);
    if (brokenEntry !== -1) {
      return rejected(`History entry ${brokenEntry + 1}: ${this.problemOf(history[brokenEntry])}`);
    }

    return { ok: true, graph, history };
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

import { z } from "zod";
import type { Graph } from "../domain/Graph";
import type { MapFile } from "../domain/MapFile";
import type { ImportMapFailure } from "../domain/ImportMapFailure";
import type { InvalidMapFailure } from "../domain/InvalidMapFailure";
import { IntegrityRules } from "./IntegrityRules";

export type DecodeResult =
  | { readonly ok: true; readonly graph: Graph; readonly history: readonly Graph[] }
  | { readonly ok: false; readonly failure: ImportMapFailure };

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
      return rejected({ code: "invalid-json" });
    }

    const envelope = EnvelopeSchema.safeParse(content);
    if (!envelope.success) return rejected({ code: "not-a-map-file" });
    if (envelope.data.version > VERSION) return rejected({ code: "newer-version" });
    if (envelope.data.version !== VERSION) return rejected({ code: "not-a-map-file" });

    const parsed = ContentSchema.safeParse(content);
    if (!parsed.success) return rejected({ code: "wrong-field-types" });

    const { map: graph, history } = parsed.data;
    const mapFailure = this.failureOf(graph);
    if (mapFailure !== undefined) return rejected(mapFailure);

    for (const [index, entry] of history.entries()) {
      const entryFailure = this.failureOf(entry);
      if (entryFailure !== undefined) {
        return rejected({ code: "invalid-history-entry", entry: index + 1, failure: entryFailure });
      }
    }

    return { ok: true, graph, history };
  }

  private failureOf(graph: Graph): InvalidMapFailure | undefined {
    return this.integrityRules.validate(graph) ?? repeatedLabel(graph) ?? nextLabelNotAboveLabels(graph);
  }
}

function rejected(failure: ImportMapFailure): DecodeResult {
  return { ok: false, failure };
}

function repeatedLabel(graph: Graph): InvalidMapFailure | undefined {
  const seen = new Set<number>();
  for (const node of graph.nodes) {
    if (seen.has(node.id)) return { code: "repeated-label", nodeId: node.id };
    seen.add(node.id);
  }
  return undefined;
}

function nextLabelNotAboveLabels(graph: Graph): InvalidMapFailure | undefined {
  if (graph.nodes.length === 0) return undefined;
  const highest = Math.max(...graph.nodes.map((node) => node.id));
  return graph.nextId > highest ? undefined : { code: "next-label-not-above", nextId: graph.nextId, highest };
}

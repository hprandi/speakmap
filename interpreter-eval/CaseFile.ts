import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { z } from "zod";
import type { Graph } from "../src/domain/Graph";
import type { SpeechLanguage } from "../src/domain/SpeechLanguage";
import { IntegrityRules } from "../src/editor/IntegrityRules";

const GraphSchema = z.object({
  nodes: z.array(
    z.object({
      id: z.number().int(),
      text: z.string(),
      parentId: z.number().int().optional(),
    }),
  ),
  focusId: z.number().int().optional(),
  nextId: z.number().int(),
});

const CaseSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["draft", "reviewed"]),
  language: z.enum(["en-US", "pt-BR"]),
  transcript: z.string(),
  inputGraph: GraphSchema,
  previousGraph: GraphSchema.optional(),
  expectedGraph: GraphSchema,
  note: z.string().optional(),
});

const CaseFileSchema = z.object({ cases: z.array(CaseSchema) });

export type EvalCase = {
  readonly id: string;
  readonly status: "draft" | "reviewed";
  readonly language: SpeechLanguage;
  readonly transcript: string;
  readonly inputGraph: Graph;
  readonly previousGraph?: Graph;
  readonly expectedGraph: Graph;
  readonly note?: string;
};

export type CaseFile = {
  readonly name: string;
  readonly cases: readonly EvalCase[];
};

export class CaseFileError extends Error {
  constructor(file: string, problem: string) {
    super(`${file}: ${problem}`);
    this.name = "CaseFileError";
  }
}

export function loadCaseFile(path: string): CaseFile {
  const name = basename(path, ".json");
  const content = parseJson(path);
  const parsed = CaseFileSchema.safeParse(content);
  if (!parsed.success) throw new CaseFileError(path, z.prettifyError(parsed.error));

  const cases: EvalCase[] = parsed.data.cases;
  checkUniqueIds(path, cases);
  for (const evalCase of cases) checkMaps(path, evalCase);
  return { name, cases };
}

function parseJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new CaseFileError(path, error instanceof Error ? error.message : String(error));
  }
}

function checkUniqueIds(path: string, cases: readonly EvalCase[]): void {
  const seen = new Set<string>();
  for (const { id } of cases) {
    if (seen.has(id)) throw new CaseFileError(path, `case ${id} appears more than once.`);
    seen.add(id);
  }
}

function checkMaps(path: string, evalCase: EvalCase): void {
  const integrityRules = new IntegrityRules();
  const maps: [string, Graph | undefined][] = [
    ["inputGraph", evalCase.inputGraph],
    ["previousGraph", evalCase.previousGraph],
    ["expectedGraph", evalCase.expectedGraph],
  ];
  for (const [field, graph] of maps) {
    const violation = graph === undefined ? undefined : integrityRules.validate(graph);
    if (violation !== undefined) throw new CaseFileError(path, `case ${evalCase.id}, ${field}: ${violation}`);
  }
}

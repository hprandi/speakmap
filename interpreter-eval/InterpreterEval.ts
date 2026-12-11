import type { Graph } from "../src/domain/Graph";
import {
  InterpretationError,
  type InterpretationErrorReason,
  type InterpretationResult,
  type Interpreter,
} from "../src/domain/Interpreter";
import { GraphStore } from "../src/editor/GraphStore";
import { InMemoryMapStorage } from "../src/editor/storage/memory/InMemoryMapStorage";
import type { CaseFile, EvalCase } from "./CaseFile";
import { MapMatcher } from "./MapMatcher";

export type RunOutcome =
  | { readonly kind: "map"; readonly graph: Graph }
  | { readonly kind: "message"; readonly message: string };

export type FailingOutcome = {
  readonly outcome: RunOutcome;
  readonly count: number;
};

export type CaseResult = {
  readonly file: string;
  readonly id: string;
  readonly transcript: string;
  readonly runs: number;
  readonly passed: number;
  readonly failures: readonly FailingOutcome[];
  readonly durationsMs: readonly number[];
};

export type SkippedCase = {
  readonly file: string;
  readonly id: string;
};

export type EvalResult = {
  readonly cases: readonly CaseResult[];
  readonly skipped: readonly SkippedCase[];
};

export type EvalOptions = {
  readonly caseIds: readonly string[];
  readonly runs: number;
};

export type EvalPlan = {
  readonly cases: number;
  readonly runsPerCase: number;
  readonly calls: number;
  readonly skipped: readonly SkippedCase[];
};

export type EvalStep = {
  readonly file: string;
  readonly id: string;
  readonly run: number;
  readonly runsPerCase: number;
  readonly call: number;
  readonly calls: number;
};

export type EvalProgressListener = {
  readonly onStart: (plan: EvalPlan) => void;
  readonly onRun: (step: EvalStep) => void;
};

const SILENT: EvalProgressListener = { onStart: () => {}, onRun: () => {} };

export class EvalSelectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EvalSelectionError";
  }
}

export class EvalStoppedError extends Error {
  constructor(file: string, id: string, run: number, reason: string) {
    super(`Stopped at ${file}:${id}, run ${run}: ${reason}`);
    this.name = "EvalStoppedError";
  }
}

type SelectedCase = {
  readonly file: string;
  readonly evalCase: EvalCase;
};

const MODEL_OUTCOME_FAILURES = new Set<InterpretationErrorReason>([
  "refused",
  "truncated-response",
  "malformed-response",
  "empty-response",
]);

export class InterpreterEval {
  private readonly interpreter: Interpreter;
  private readonly matcher: MapMatcher;
  private readonly now: () => number;

  constructor(interpreter: Interpreter, matcher: MapMatcher = new MapMatcher(), now: () => number = () => performance.now()) {
    this.interpreter = interpreter;
    this.matcher = matcher;
    this.now = now;
  }

  async run(
    files: readonly CaseFile[],
    options: EvalOptions,
    progress: EvalProgressListener = SILENT,
  ): Promise<EvalResult> {
    const selected = select(files, options.caseIds);
    const reviewed = selected.filter(({ evalCase }) => evalCase.status === "reviewed");
    const skipped = selected
      .filter(({ evalCase }) => evalCase.status === "draft")
      .map(({ file, evalCase }) => ({ file, id: evalCase.id }));

    const calls = reviewed.length * options.runs;
    progress.onStart({ cases: reviewed.length, runsPerCase: options.runs, calls, skipped });

    const cases: CaseResult[] = [];
    for (const [index, { file, evalCase }] of reviewed.entries()) {
      const reportRun = (run: number) =>
        progress.onRun({ file, id: evalCase.id, run, runsPerCase: options.runs, call: index * options.runs + run, calls });
      cases.push(await this.runCase(file, evalCase, options.runs, reportRun));
    }
    return { cases, skipped };
  }

  private async runCase(
    file: string,
    evalCase: EvalCase,
    runs: number,
    reportRun: (run: number) => void,
  ): Promise<CaseResult> {
    let passed = 0;
    const durationsMs: number[] = [];
    const failures = new Map<string, { outcome: RunOutcome; count: number }>();

    for (let run = 1; run <= runs; run++) {
      reportRun(run);
      const { graph, outcome, durationMs } = await this.runOnce(file, evalCase, run);
      durationsMs.push(durationMs);
      if (this.matcher.matches(graph, evalCase.expectedGraph)) {
        passed++;
        continue;
      }
      const key = outcomeKey(outcome);
      const existing = failures.get(key);
      failures.set(key, { outcome, count: (existing?.count ?? 0) + 1 });
    }

    return {
      file,
      id: evalCase.id,
      transcript: evalCase.transcript,
      runs,
      passed,
      failures: [...failures.values()].sort((first, second) => second.count - first.count),
      durationsMs,
    };
  }

  private async runOnce(
    file: string,
    evalCase: EvalCase,
    run: number,
  ): Promise<{ graph: Graph; outcome: RunOutcome; durationMs: number }> {
    const startedAt = this.now();
    const answer = await this.interpret(file, evalCase, run);
    const durationMs = Math.round(this.now() - startedAt);
    return { ...grade(evalCase, answer), durationMs };
  }

  private async interpret(file: string, evalCase: EvalCase, run: number): Promise<InterpretationResult | ModelFailure> {
    try {
      return await this.interpreter.interpret(
        evalCase.transcript,
        evalCase.inputGraph,
        evalCase.language,
        new AbortController().signal,
      );
    } catch (error) {
      if (error instanceof InterpretationError && MODEL_OUTCOME_FAILURES.has(error.reason)) {
        return { failure: `failed: ${error.reason}` };
      }
      throw new EvalStoppedError(file, evalCase.id, run, stopReason(error));
    }
  }
}

type ModelFailure = { readonly failure: string };

function stopReason(error: unknown): string {
  if (error instanceof InterpretationError) return error.status === undefined ? error.reason : `${error.reason} ${error.status}`;
  return error instanceof Error ? error.message : String(error);
}

function grade(evalCase: EvalCase, answer: InterpretationResult | ModelFailure): { graph: Graph; outcome: RunOutcome } {
  const unchanged = (message: string) => ({ graph: evalCase.inputGraph, outcome: { kind: "message", message } as const });

  if ("failure" in answer) return unchanged(answer.failure);
  if ("error" in answer) return unchanged(answer.error.message);

  const history = evalCase.previousGraph === undefined ? [] : [evalCase.previousGraph];
  const store = new GraphStore(new InMemoryMapStorage(evalCase.inputGraph, history));
  const applied = store.apply(answer.operations);
  if (!applied.ok) return unchanged(`rejected: ${JSON.stringify(applied.failure)}`);

  return { graph: applied.graph, outcome: { kind: "map", graph: applied.graph } };
}

function select(files: readonly CaseFile[], caseIds: readonly string[]): SelectedCase[] {
  const all = files.flatMap((file) => file.cases.map((evalCase) => ({ file: file.name, evalCase })));
  if (caseIds.length === 0) return all;

  for (const caseId of caseIds) {
    if (!all.some((selected) => isSelectedBy(selected, caseId))) {
      throw new EvalSelectionError(`Case ${caseId} matches no case.`);
    }
  }
  return all.filter((selected) => caseIds.some((caseId) => isSelectedBy(selected, caseId)));
}

function isSelectedBy({ file, evalCase }: SelectedCase, caseId: string): boolean {
  const separator = caseId.lastIndexOf(":");
  if (separator === -1) return evalCase.id === caseId;
  return file === caseId.slice(0, separator) && evalCase.id === caseId.slice(separator + 1);
}

function outcomeKey(outcome: RunOutcome): string {
  if (outcome.kind === "message") return `message:${outcome.message}`;
  const nodes = outcome.graph.nodes.map(({ id, text, parentId }) => [id, text, parentId ?? null]);
  return `map:${JSON.stringify(nodes)}`;
}

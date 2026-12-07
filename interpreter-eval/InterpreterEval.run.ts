import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";
import { ClaudeInterpreter, EFFORT, MODEL } from "../src/interpreter/claude/ClaudeInterpreter";
import { SYSTEM_PROMPT } from "../src/interpreter/claude/SystemPrompt";
import { CaseFileError, loadCaseFile } from "./CaseFile";
import { formatPlan, formatStep, formatSummary, resultFileContent } from "./EvalReport";
import { EvalSelectionError, EvalStoppedError, InterpreterEval } from "./InterpreterEval";

const DEFAULT_RUNS = 3;
const ENV_FILE = ".env.local";
const CASES_FOLDER = join(import.meta.dirname, "cases");
const RESULTS_FOLDER = join(import.meta.dirname, "results");

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      case: { type: "string", multiple: true, default: [] },
      runs: { type: "string", default: String(DEFAULT_RUNS) },
    },
  });

  const runs = Number(values.runs);
  if (!Number.isInteger(runs) || runs < 1) fail(`--runs must be a positive whole number, not "${values.runs}".`);

  const files = (positionals.length > 0 ? positionals : caseFilesInFolder()).map(loadCaseFile);

  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
  if (!process.env.ANTHROPIC_API_KEY) {
    fail(`No Anthropic API key. Set ANTHROPIC_API_KEY in the shell or in ${ENV_FILE} at the repository root.`);
  }

  const promptFingerprint = createHash("sha256").update(SYSTEM_PROMPT).digest("hex").slice(0, 12);
  const progressLine = new ProgressLine();
  const interpreterEval = new InterpreterEval(new ClaudeInterpreter(new Anthropic()));
  let result;
  try {
    result = await interpreterEval.run(files, { caseIds: values.case, runs }, {
      onStart: (plan) => console.log(formatPlan(plan, files.map((file) => file.name), { model: MODEL, effort: EFFORT, promptFingerprint })),
      onRun: (step) => progressLine.show(formatStep(step)),
    });
  } finally {
    progressLine.clear();
  }

  const time = new Date().toISOString();
  mkdirSync(RESULTS_FOLDER, { recursive: true });
  const resultPath = join(RESULTS_FOLDER, `${time.replaceAll(":", "-")}.json`);
  writeFileSync(resultPath, resultFileContent(result, { time, model: MODEL, effort: EFFORT, promptFingerprint, runsPerCase: runs }));
  console.log(`\n${formatSummary(result, relative(process.cwd(), resultPath))}`);
}

class ProgressLine {
  private readonly overwrites = process.stdout.isTTY;
  private shown = false;

  show(line: string): void {
    if (!this.overwrites) {
      console.log(line);
      return;
    }
    process.stdout.write(`\r\x1b[2K${line}`);
    this.shown = true;
  }

  clear(): void {
    if (this.shown) process.stdout.write("\r\x1b[2K");
    this.shown = false;
  }
}

function caseFilesInFolder(): string[] {
  if (!existsSync(CASES_FOLDER)) return [];
  return readdirSync(CASES_FOLDER)
    .filter((name) => name.endsWith(".json"))
    .map((name) => join(CASES_FOLDER, name));
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

main().catch((error: unknown) => {
  const expected = error instanceof CaseFileError || error instanceof EvalSelectionError || error instanceof EvalStoppedError;
  if (expected) fail(error.message);
  throw error;
});

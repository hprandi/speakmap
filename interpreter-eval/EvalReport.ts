import type { EvalPlan, EvalResult, EvalStep } from "./InterpreterEval";

export type EvalRunInfo = {
  readonly time: string;
  readonly model: string;
  readonly effort: string;
  readonly promptFingerprint: string;
  readonly runsPerCase: number;
};

export type InterpreterSetup = {
  readonly model: string;
  readonly effort: string;
  readonly promptFingerprint: string;
};

export function formatPlan(plan: EvalPlan, fileNames: readonly string[], setup: InterpreterSetup): string {
  return [
    `Starting interpreter eval: ${plan.cases} cases x ${plan.runsPerCase} runs = ${plan.calls} calls`,
    `  files:  ${fileNames.join(", ") || "(none)"}`,
    `  model:  ${setup.model}, effort ${setup.effort}, prompt ${setup.promptFingerprint}`,
  ].join("\n");
}

export function formatStep(step: EvalStep): string {
  return `Currently running ${step.file}:${step.id} run ${step.run}/${step.runsPerCase} [${step.call}/${step.calls}]`;
}

export function formatSummary(result: EvalResult, resultPath: string): string {
  const succeeded = result.cases.filter((caseResult) => caseResult.passed === caseResult.runs);
  const failed = result.cases.filter((caseResult) => caseResult.passed < caseResult.runs);
  return [
    `Succeeded: ${succeeded.length}`,
    `Failed:    ${countWithIds(failed)}`,
    `Skipped:   ${countWithIds(result.skipped)}`,
    `Details:   ${resultPath}`,
  ].join("\n");
}

export function resultFileContent(result: EvalResult, info: EvalRunInfo): string {
  return JSON.stringify({ ...info, ...result }, null, 2);
}

function countWithIds(cases: readonly { readonly file: string; readonly id: string }[]): string {
  if (cases.length === 0) return "0";
  return `${cases.length}  (${cases.map(({ file, id }) => `${file}:${id}`).join(", ")})`;
}

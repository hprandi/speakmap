import type { Graph, GraphNode } from "../src/domain/Graph";
import type { EvalResult, RunOutcome } from "./InterpreterEval";

export type EvalRunInfo = {
  readonly time: string;
  readonly model: string;
  readonly effort: string;
  readonly promptFingerprint: string;
  readonly runsPerCase: number;
};

export function formatReport(result: EvalResult): string {
  const lines: string[] = [];
  for (const caseResult of result.cases) {
    lines.push(`${caseResult.file}:${caseResult.id}  "${caseResult.transcript}"  ${caseResult.passed}/${caseResult.runs}`);
    for (const failure of caseResult.failures) {
      const [first, ...rest] = describeOutcome(failure.outcome);
      lines.push(`    ${failure.count}x  ${first}`);
      for (const line of rest) lines.push(`         ${line}`);
    }
  }

  const runs = result.cases.reduce((total, caseResult) => total + caseResult.runs, 0);
  lines.push("---");
  lines.push(`${result.cases.length} cases, ${runs} runs, ${result.skipped.length} draft cases skipped`);
  for (const skipped of result.skipped) lines.push(`  skipped (not reviewed): ${skipped.file}:${skipped.id}`);
  return lines.join("\n");
}

export function resultFileContent(result: EvalResult, info: EvalRunInfo): string {
  return JSON.stringify({ ...info, ...result }, null, 2);
}

function describeOutcome(outcome: RunOutcome): string[] {
  if (outcome.kind === "message") return [outcome.message];
  return outcome.graph.nodes.length === 0 ? ["(empty map)"] : treeLines(outcome.graph);
}

function treeLines(graph: Graph): string[] {
  const lines: string[] = [];
  const visit = (node: GraphNode, depth: number) => {
    lines.push(`${"  ".repeat(depth)}${node.id} ${node.text}`);
    for (const child of graph.nodes.filter((each) => each.parentId === node.id)) visit(child, depth + 1);
  };
  for (const root of graph.nodes.filter((node) => node.parentId === undefined)) visit(root, 0);
  return lines;
}

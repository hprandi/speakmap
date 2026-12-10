import type { Graph } from "../domain/Graph";
import type { InterpretationResult } from "../domain/Interpreter";
import type { Language } from "../domain/Language";

export type Cycle = {
  readonly abortController: AbortController;
  readonly language: Language;
  readonly graphBefore: Graph;
  transcript?: string;
  interpretation?: InterpretationResult;
};

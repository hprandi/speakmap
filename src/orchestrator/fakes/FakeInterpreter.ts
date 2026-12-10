import type { Graph } from "../../domain/Graph";
import type { InterpretationResult, Interpreter } from "../../domain/Interpreter";
import type { Language } from "../../domain/Language";
import { deferred } from "./Deferred";

export class FakeInterpreter implements Interpreter {
  calls: { transcript: string; graph: Graph; language: Language; signal: AbortSignal }[] = [];
  result = deferred<InterpretationResult>();

  interpret(transcript: string, graph: Graph, language: Language, signal: AbortSignal): Promise<InterpretationResult> {
    this.calls.push({ transcript, graph, language, signal });
    return this.result.promise;
  }
}

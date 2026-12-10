import type { Graph } from "./Graph";
import type { Operation } from "./Operation";
import type { Language } from "./Language";

export type InterpretationResult =
  | { readonly operations: readonly Operation[] }
  | { readonly error: { readonly message: string } };

export interface Interpreter {
  interpret(
    transcript: string,
    graph: Graph,
    language: Language,
    signal: AbortSignal,
  ): Promise<InterpretationResult>;
}

export type InterpretationErrorReason =
  | "refused"
  | "truncated-response"
  | "malformed-response"
  | "empty-response"
  | "invalid-key"
  | "rate-limited"
  | "network"
  | "aborted"
  | "api-error"
  | "unexpected";

export class InterpretationError extends Error {
  readonly reason: InterpretationErrorReason;
  readonly status?: number;

  constructor(reason: InterpretationErrorReason, status?: number) {
    super(reason);
    this.name = "InterpretationError";
    this.reason = reason;
    this.status = status;
  }
}

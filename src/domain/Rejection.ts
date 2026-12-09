import type { MapProblem } from "./MapProblem";

export type Rejection =
  | MapProblem
  | { readonly code: "no-operations" }
  | { readonly code: "undo-not-first" }
  | { readonly code: "nothing-to-undo" };

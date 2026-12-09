import type { MapProblem } from "./MapProblem";

export type MapFileProblem =
  | MapProblem
  | { readonly code: "invalid-json" }
  | { readonly code: "not-a-map-file" }
  | { readonly code: "newer-version" }
  | { readonly code: "wrong-field-types" }
  | { readonly code: "invalid-history-entry"; readonly entry: number; readonly problem: MapProblem };

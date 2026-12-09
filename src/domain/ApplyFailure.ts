import type { InvalidMapFailure } from "./InvalidMapFailure";

export type ApplyFailure =
  | InvalidMapFailure
  | { readonly code: "no-operations" }
  | { readonly code: "undo-not-first" }
  | { readonly code: "nothing-to-undo" };

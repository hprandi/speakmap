import type { ImportMapFailure } from "./ImportMapFailure";

export type ErrorNotice =
  | { readonly type: "map-restore-failed"; readonly failure: ImportMapFailure }
  | { readonly type: "map-store-failed"; readonly detail: string };

export type InvalidMapFailure =
  | { readonly code: "missing-node"; readonly nodeId: number }
  | { readonly code: "empty-text" }
  | { readonly code: "node-under-own-descendant"; readonly nodeId: number }
  | { readonly code: "multiple-roots"; readonly nodeIds: readonly [number, number] }
  | { readonly code: "repeated-label"; readonly nodeId: number }
  | { readonly code: "next-label-not-above"; readonly nextId: number; readonly highest: number };

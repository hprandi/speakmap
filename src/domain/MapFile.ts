import type { Graph } from "./Graph";

export type MapFile = {
  readonly format: "speakmap-map";
  readonly version: 1;
  readonly savedAt: string;
  readonly map: Graph;
  readonly history: readonly Graph[];
};

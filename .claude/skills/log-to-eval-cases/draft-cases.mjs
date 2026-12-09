import { readFileSync, writeFileSync } from "node:fs";

const [logPath, outputPath] = process.argv.slice(2);
if (!logPath || !outputPath) {
  console.error("Usage: node draft-cases.mjs <utterance log> <case file to write>");
  process.exit(1);
}

const { entries } = JSON.parse(readFileSync(logPath, "utf8"));
const history = [];
const cases = [];
const left = [];

for (const entry of entries) {
  const kind = entry.kind ?? "utterance";
  if (kind === "map-loaded") {
    history.length = 0;
    left.push(`${entry.id}: map loaded from ${entry.fileName}; undo targets after it are unknown`);
    continue;
  }
  if (kind !== "utterance") {
    left.push(`${entry.id}: ${kind} entry`);
    continue;
  }

  const operations = entry.interpretation?.operations ?? [];
  const recordedUndo = operations[0]?.type === "undo";
  const interpretationFlagged = entry.flaggedErrors.includes("interpretation");
  const previousGraph = history.at(-1);

  if (!entry.transcript || entry.outcome === "cancelled" || entry.outcome === "empty") {
    left.push(`${entry.id}: no transcript (${entry.outcome})`);
  } else {
    const unchanged = entry.outcome !== "applied";
    cases.push({
      id: entry.id,
      status: "draft",
      language: entry.language,
      transcript: entry.transcript,
      inputGraph: entry.graphBefore,
      ...(previousGraph && (recordedUndo || interpretationFlagged) ? { previousGraph } : {}),
      expectedGraph: unchanged ? entry.graphBefore : entry.graphAfter,
      note: noteFor(entry, interpretationFlagged),
    });
  }

  if (entry.outcome === "applied") {
    if (!recordedUndo) history.push(entry.graphBefore);
    else if (operations.length === 1) history.pop();
  }
}

writeFileSync(outputPath, `${JSON.stringify({ cases }, null, 2)}\n`);
console.log(`Wrote ${cases.length} draft cases to ${outputPath}`);
for (const line of left) console.log(`Left out ${line}`);

function noteFor(entry, interpretationFlagged) {
  const parts = [`Recorded: ${entry.outcome}${entry.reason ? ` (${reasonText(entry.reason)})` : ""}.`];
  if (entry.flaggedErrors.length > 0) parts.push(`Flagged: ${entry.flaggedErrors.join(", ")}.`);
  if (interpretationFlagged) parts.push("Expected map still to be drafted from the error note.");
  if (entry.errorNote.trim()) parts.push(entry.errorNote.trim());
  return parts.join(" ");
}

/** Logs saved before reasons became codes hold the reason as text. */
function reasonText(reason) {
  if (typeof reason === "string") return reason;
  return formatCode(reason.code === "rejected" ? reason.rejection : reason);
}

/** Same format as the interpreter eval's formatCode. */
function formatCode({ code, ...data }) {
  const values = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  return Object.keys(values).length === 0 ? code : `${code} ${JSON.stringify(values)}`;
}

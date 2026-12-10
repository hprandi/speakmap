import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { InterpretationResult } from "../../../domain/Interpreter";
import type {
  ErrorKind,
  UtteranceEntry,
  UtteranceOutcome,
} from "../../../orchestrator/utterance-log/UtteranceLogEntry";
import { orchestratorFailureToMessage } from "../../messages/OrchestratorFailureToMessage";
import { FlagErrorDialog } from "./FlagErrorDialog";

const OUTCOME_KEYS = {
  applied: "utteranceLog.outcomes.applied",
  rejected: "utteranceLog.outcomes.rejected",
  "interpretation-error": "utteranceLog.outcomes.interpretationError",
  "transcription-error": "utteranceLog.outcomes.transcriptionError",
  cancelled: "utteranceLog.outcomes.cancelled",
  empty: "utteranceLog.outcomes.empty",
} as const satisfies Record<UtteranceOutcome, string>;

const ERROR_KIND_KEYS = {
  transcription: "utteranceLog.errorKinds.transcription",
  interpretation: "utteranceLog.errorKinds.interpretation",
  other: "utteranceLog.errorKinds.other",
} as const satisfies Record<ErrorKind, string>;

type UtteranceLogEntryBlockProps = {
  readonly entry: UtteranceEntry;
  readonly onFlagErrors: (flaggedErrors: readonly ErrorKind[], errorNote: string) => void;
};

export function UtteranceLogEntryBlock({ entry, onFlagErrors }: UtteranceLogEntryBlockProps) {
  const { t } = useTranslation();
  const [flagging, setFlagging] = useState(false);
  const hasFlaggedErrors = entry.flaggedErrors.length > 0 || entry.errorNote !== "";
  const outcome = t(OUTCOME_KEYS[entry.outcome]);
  const flaggedKinds = entry.flaggedErrors.map((kind) => t(ERROR_KIND_KEYS[kind])).join(", ");

  return (
    <article className="utterance-log-entry" data-outcome={entry.outcome}>
      <header className="utterance-log-entry-header">
        <h3>{entry.id}</h3>
        <button type="button" onClick={() => setFlagging(true)}>
          {t("utteranceLog.flagError")}
        </button>
      </header>
      {entry.transcript !== undefined && <p>{t("utteranceLog.transcript", { transcript: entry.transcript })}</p>}
      {entry.interpretation !== undefined && (
        <div>
          {t("utteranceLog.interpretation")}
          <pre>{interpretationText(entry.interpretation)}</pre>
        </div>
      )}
      <p>
        {entry.failure === undefined
          ? t("utteranceLog.result", { result: outcome })
          : t("utteranceLog.resultWithFailure", {
              result: outcome,
              failure: orchestratorFailureToMessage(entry.failure, t),
            })}
      </p>
      {hasFlaggedErrors && (
        <p className="utterance-log-flagged">
          {t("utteranceLog.flagged", { kinds: flaggedKinds })}
          {entry.errorNote !== "" && <> {t("utteranceLog.note", { note: entry.errorNote })}</>}
        </p>
      )}
      {flagging && <FlagErrorDialog entry={entry} onConfirm={onFlagErrors} onClose={() => setFlagging(false)} />}
    </article>
  );
}

function interpretationText(interpretation: InterpretationResult): string {
  if ("error" in interpretation) return interpretation.error.message;
  return JSON.stringify(interpretation.operations, null, 2);
}

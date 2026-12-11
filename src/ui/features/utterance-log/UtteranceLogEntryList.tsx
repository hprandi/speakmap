import type {
  ErrorEntry,
  ErrorKind,
  MapLoadedEntry,
  UtteranceLogEntry,
} from "../../../orchestrator/utterance-log/UtteranceLogEntry";
import { useTranslation } from "react-i18next";
import { orchestratorFailureToMessage } from "../../messages/OrchestratorFailureToMessage";
import { useFollowBottom } from "./UseFollowBottom";
import { UtteranceLogEntryBlock } from "./UtteranceLogEntryBlock";

type UtteranceLogEntryListProps = {
  readonly entries: readonly UtteranceLogEntry[];
  readonly onFlagErrors: (id: string, flaggedErrors: readonly ErrorKind[], errorNote: string) => void;
};

export function UtteranceLogEntryList({ entries, onFlagErrors }: UtteranceLogEntryListProps) {
  const { ref, onScroll } = useFollowBottom<HTMLOListElement>(entries);

  return (
    <ol className="utterance-log-entries" ref={ref} onScroll={onScroll}>
      {entries.map((entry) => (
        <li key={entry.id}>
          {entry.kind === "utterance" && (
            <UtteranceLogEntryBlock
              entry={entry}
              onFlagErrors={(flaggedErrors, errorNote) => onFlagErrors(entry.id, flaggedErrors, errorNote)}
            />
          )}
          {entry.kind === "map-loaded" && <MapLoadedEntryBlock entry={entry} />}
          {entry.kind === "error" && <ErrorEntryBlock entry={entry} />}
        </li>
      ))}
    </ol>
  );
}

function MapLoadedEntryBlock({ entry }: { readonly entry: MapLoadedEntry }) {
  const { t } = useTranslation();

  return (
    <article className="utterance-log-entry" data-kind="map-loaded">
      <header className="utterance-log-entry-header">
        <h3>{entry.id}</h3>
      </header>
      <p>{t("utteranceLog.imported", { fileName: entry.fileName })}</p>
    </article>
  );
}

function ErrorEntryBlock({ entry }: { readonly entry: ErrorEntry }) {
  const { t } = useTranslation();

  return (
    <article className="utterance-log-entry" data-kind="error">
      <header className="utterance-log-entry-header">
        <h3>{entry.id}</h3>
      </header>
      <p>{t("utteranceLog.error", { failure: orchestratorFailureToMessage(entry.failure, t) })}</p>
    </article>
  );
}

import { useState } from "react";
import { createPortal } from "react-dom";
import type { UtteranceLog } from "../../../orchestrator/utterance-log/UtteranceLog";
import logIcon from "../../assets/icons/log.svg";
import { downloadJsonFile } from "../../browser-apis/DownloadJsonFile";
import { Icon } from "../../components/Icon";
import { useUtteranceLog } from "./UseUtteranceLog";
import { UtteranceLogEntryList } from "./UtteranceLogEntryList";
import "./UtteranceLogPanel.css";

type UtteranceLogPanelProps = {
  readonly utteranceLog: UtteranceLog;
};

export function UtteranceLogPanel({ utteranceLog }: UtteranceLogPanelProps) {
  const [open, setOpen] = useState(false);
  const entries = useUtteranceLog(utteranceLog);

  function save() {
    const savedAt = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
    downloadJsonFile(`speakmap-log-${savedAt}.json`, utteranceLog.toJson());
  }

  return (
    <>
      <button
        type="button"
        className="utterance-log-toggle"
        aria-label={open ? "Close utterance log" : "Open utterance log"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon src={logIcon} size={16} />
      </button>
      {open &&
        createPortal(
          <aside className="utterance-log" aria-label="Utterance log">
            <header className="utterance-log-header">
              <h2>Utterance log</h2>
              <button type="button" className="utterance-log-save" onClick={save}>
                Save
              </button>
            </header>
            <UtteranceLogEntryList
              entries={entries}
              onFlagErrors={(id, flaggedErrors, errorNote) =>
                utteranceLog.flagErrors(id, flaggedErrors, errorNote)
              }
            />
          </aside>,
          document.body,
        )}
    </>
  );
}

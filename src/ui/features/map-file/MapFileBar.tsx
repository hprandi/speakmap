import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import type { GraphStore } from "../../../editor/GraphStore";
import { MapFileCodec } from "../../../editor/MapFileCodec";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import checkIcon from "../../assets/icons/check.svg";
import { saveJsonFile } from "../../browser-apis/SaveJsonFile";
import { Icon } from "../../components/Icon";
import { useGraphStoreState } from "../../hooks/UseGraphStoreState";
import { useOrchestratorState } from "../../hooks/UseOrchestratorState";
import { defaultMapFileName } from "./MapFileName";
import "./MapFileBar.css";
import { ReplaceMapDialog } from "./ReplaceMapDialog";
import { saveButtonState, type SaveButtonStatus } from "./SaveButtonState";
import { useLeavePageWarning } from "./UseLeavePageWarning";

const codec = new MapFileCodec();

const SAVE_LABEL_KEYS = {
  empty: "mapFile.save",
  unsaved: "mapFile.save",
  saved: "mapFile.saved",
} as const satisfies Record<SaveButtonStatus, string>;

const SAVE_NAME_KEYS = {
  empty: "mapFile.saveNameEmpty",
  unsaved: "mapFile.saveNameUnsaved",
  saved: "mapFile.saveNameSaved",
} as const satisfies Record<SaveButtonStatus, string>;

type MapFileBarProps = {
  readonly graphStore: GraphStore;
  readonly orchestrator: Orchestrator;
};

export function MapFileBar({ graphStore, orchestrator }: MapFileBarProps) {
  const { t } = useTranslation();
  const { graph, hasUnsavedChanges } = useGraphStoreState(graphStore);
  const { status } = useOrchestratorState(orchestrator);
  const saveButton = saveButtonState({ isMapEmpty: graph.nodes.length === 0, hasUnsavedChanges });
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useLeavePageWarning(hasUnsavedChanges);

  async function save() {
    const savedGraph = graphStore.getGraph();
    const savedAt = new Date();
    const json = codec.encode(savedGraph, graphStore.getHistory(), savedAt);
    try {
      const outcome = await saveJsonFile(defaultMapFileName(savedAt), json);
      if (outcome === "saved") graphStore.markSaved(savedGraph);
    } catch (error) {
      orchestrator.reportFailure({ code: "save-failed", detail: messageOf(error) });
    }
  }

  function load() {
    if (hasUnsavedChanges) setConfirmingReplace(true);
    else openFilePicker();
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  async function loadChosenFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file === undefined) return;
    orchestrator.loadMap(file.name, await file.text());
  }

  return (
    <section className="map-file-bar" aria-label={t("mapFile.bar")}>
      <button type="button" className="map-file-button" aria-label={t("mapFile.loadName")} disabled={status !== "idle"} onClick={load}>
        {t("mapFile.load")}
      </button>
      <button
        type="button"
        className="map-file-button"
        data-emphasized={saveButton.emphasized}
        aria-label={t(SAVE_NAME_KEYS[saveButton.status])}
        disabled={saveButton.disabled}
        onClick={() => void save()}
      >
        {saveButton.status === "saved" && <Icon src={checkIcon} size={14} />}
        {t(SAVE_LABEL_KEYS[saveButton.status])}
      </button>
      <input
        ref={fileInputRef}
        className="map-file-input"
        type="file"
        accept=".json,application/json"
        onChange={(event) => void loadChosenFile(event)}
      />
      {confirmingReplace && (
        <ReplaceMapDialog onConfirm={openFilePicker} onClose={() => setConfirmingReplace(false)} />
      )}
    </section>
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

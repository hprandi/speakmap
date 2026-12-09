import { useRef, useState, type ChangeEvent } from "react";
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

const SAVE_BUTTON_LABELS: Record<SaveButtonStatus, string> = {
  empty: "Save",
  unsaved: "Save",
  saved: "Saved",
};

const SAVE_BUTTON_NAMES: Record<SaveButtonStatus, string> = {
  empty: "Save map",
  unsaved: "Save map, unsaved changes",
  saved: "Save map, all changes saved",
};

type MapFileBarProps = {
  readonly graphStore: GraphStore;
  readonly orchestrator: Orchestrator;
};

export function MapFileBar({ graphStore, orchestrator }: MapFileBarProps) {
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
      orchestrator.reportError({ code: "save-failed", detail: messageOf(error) });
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
    <section className="map-file-bar" aria-label="Map file">
      <button type="button" className="map-file-button" aria-label="Load map" disabled={status !== "idle"} onClick={load}>
        Load
      </button>
      <button
        type="button"
        className="map-file-button"
        data-emphasized={saveButton.emphasized}
        aria-label={SAVE_BUTTON_NAMES[saveButton.status]}
        disabled={saveButton.disabled}
        onClick={() => void save()}
      >
        {saveButton.status === "saved" && <Icon src={checkIcon} size={14} />}
        {SAVE_BUTTON_LABELS[saveButton.status]}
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

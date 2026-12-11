import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import type { GraphStore } from "../../../editor/GraphStore";
import { MapFileCodec } from "../../../editor/MapFileCodec";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import { saveJsonFile } from "../../browser-apis/SaveJsonFile";
import { useGraphStoreState } from "../../hooks/UseGraphStoreState";
import { useOrchestratorState } from "../../hooks/UseOrchestratorState";
import { defaultMapFileName } from "./MapFileName";
import "./MapFileBar.css";
import { ReplaceMapDialog, type ReplaceMapAction } from "./ReplaceMapDialog";

const codec = new MapFileCodec();

type MapFileBarProps = {
  readonly graphStore: GraphStore;
  readonly orchestrator: Orchestrator;
};

export function MapFileBar({ graphStore, orchestrator }: MapFileBarProps) {
  const { t } = useTranslation();
  const { graph } = useGraphStoreState(graphStore);
  const { status } = useOrchestratorState(orchestrator);
  const isMapEmpty = graph.nodes.length === 0;
  const isIdle = status === "idle";
  const [replaceAction, setReplaceAction] = useState<ReplaceMapAction | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function exportMap() {
    const savedAt = new Date();
    const json = codec.encode(graphStore.getGraph(), graphStore.getHistory(), savedAt);
    try {
      await saveJsonFile(defaultMapFileName(savedAt), json);
    } catch (error) {
      orchestrator.reportFailure({ code: "save-failed", detail: messageOf(error) });
    }
  }

  function importMap() {
    if (isMapEmpty) openFilePicker();
    else setReplaceAction("import");
  }

  function confirmReplace() {
    if (replaceAction === "new-map") orchestrator.newMap();
    else openFilePicker();
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  async function importChosenFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file === undefined) return;
    orchestrator.loadMap(file.name, await file.text());
  }

  return (
    <section className="map-file-bar" aria-label={t("mapFile.bar")}>
      <button
        type="button"
        className="map-file-button"
        aria-label={t("mapFile.newMapName")}
        disabled={isMapEmpty || !isIdle}
        onClick={() => setReplaceAction("new-map")}
      >
        {t("mapFile.newMap")}
      </button>
      <button type="button" className="map-file-button" aria-label={t("mapFile.importName")} disabled={!isIdle} onClick={importMap}>
        {t("mapFile.import")}
      </button>
      <button
        type="button"
        className="map-file-button"
        aria-label={t("mapFile.exportName")}
        disabled={isMapEmpty}
        onClick={() => void exportMap()}
      >
        {t("mapFile.export")}
      </button>
      <input
        ref={fileInputRef}
        className="map-file-input"
        type="file"
        accept=".json,application/json"
        onChange={(event) => void importChosenFile(event)}
      />
      {replaceAction !== null && (
        <ReplaceMapDialog action={replaceAction} onConfirm={confirmReplace} onClose={() => setReplaceAction(null)} />
      )}
    </section>
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

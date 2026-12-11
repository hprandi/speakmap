import { useMemo, useState, type ComponentType } from "react";
import type { Interpreter } from "../../domain/Interpreter";
import type { RendererProps } from "../../domain/RendererProps";
import type { Transcriber } from "../../domain/Transcriber";
import type { GraphStore } from "../../editor/GraphStore";
import type { ErrorNoticeQueue } from "../../notices/ErrorNoticeQueue";
import { Orchestrator } from "../../orchestrator/Orchestrator";
import { UtteranceLog } from "../../orchestrator/utterance-log/UtteranceLog";
import { FloatingPanel } from "../components/FloatingPanel";
import { ApiKeyButton } from "../features/api-key/ApiKeyButton";
import { ApiKeyCard } from "../features/api-key/ApiKeyCard";
import { ApiKeyStorage } from "../features/api-key/ApiKeyStorage";
import { Brand } from "../features/brand/Brand";
import { StatusPill } from "../features/cycle/StatusPill";
import { GraphView } from "../features/graph-view/GraphView";
import { useErrorNotices } from "../features/error-notices/UseErrorNotices";
import { MapFileBar } from "../features/map-file/MapFileBar";
import { UnsupportedBrowserCard } from "../features/push-to-talk/UnsupportedBrowserCard";
import { usePushToTalk } from "../features/push-to-talk/UsePushToTalk";
import { LanguageSelector } from "../features/language/LanguageSelector";
import { MicrophoneCard } from "../features/microphone/MicrophoneCard";
import type { MicrophonePermission } from "../features/microphone/MicrophonePermission";
import { useMicrophonePermission } from "../features/microphone/UseMicrophonePermission";
import { useAppLanguage } from "../features/language/UseAppLanguage";
import { UtteranceLogPanel } from "../features/utterance-log/UtteranceLogPanel";
import "./App.css";

const apiKeyStorage = new ApiKeyStorage();

export type AppProps = {
  readonly transcriber: Transcriber;
  readonly microphonePermission: MicrophonePermission;
  readonly graphStore: GraphStore;
  readonly errorNotices: ErrorNoticeQueue;
  readonly createInterpreter: (apiKey: string) => Interpreter;
  readonly Renderer: ComponentType<RendererProps>;
};

export function App({
  transcriber,
  microphonePermission,
  graphStore,
  errorNotices,
  createInterpreter,
  Renderer,
}: AppProps) {
  const [apiKey, setApiKey] = useState(() => apiKeyStorage.get());
  const [language, changeLanguage] = useAppLanguage();
  const supported = transcriber.isSupported();
  const hasApiKey = apiKey !== null;
  const microphoneState = useMicrophonePermission(microphonePermission);
  const microphoneMissing = microphoneState === "prompt" || microphoneState === "denied";
  const card = !supported ? (
    <UnsupportedBrowserCard />
  ) : !hasApiKey ? (
    <ApiKeyCard onSave={saveApiKey} />
  ) : microphoneMissing ? (
    <MicrophoneCard permission={microphonePermission} blocked={microphoneState === "denied"} />
  ) : null;

  const { orchestrator, utteranceLog } = useMemo(() => {
    const utteranceLog = new UtteranceLog();
    const orchestrator = new Orchestrator({
      transcriber,
      graphStore,
      utteranceLog,
      interpreter: createInterpreter(apiKey ?? ""),
    });
    return { orchestrator, utteranceLog };
  }, [transcriber, graphStore, createInterpreter, apiKey]);
  usePushToTalk(orchestrator, language, card === null);
  useErrorNotices(errorNotices);

  function saveApiKey(key: string) {
    apiKeyStorage.set(key);
    setApiKey(apiKeyStorage.get());
  }

  function clearApiKey() {
    apiKeyStorage.clear();
    setApiKey(null);
  }

  return (
    <main className="app">
      <div className="app-map">
        <GraphView graphStore={graphStore} Renderer={Renderer} showEmptyHint={card === null} />
      </div>
      {card !== null && <div className="app-card">{card}</div>}
      <header className="app-header">
        <FloatingPanel>
          <Brand />
          <MapFileBar graphStore={graphStore} orchestrator={orchestrator} />
        </FloatingPanel>
        <FloatingPanel>
          <LanguageSelector language={language} onChange={changeLanguage} />
          {apiKey !== null && <ApiKeyButton apiKey={apiKey} onClear={clearApiKey} />}
          <UtteranceLogPanel utteranceLog={utteranceLog} />
        </FloatingPanel>
      </header>
      <footer className="app-footer">{card === null && <StatusPill orchestrator={orchestrator} />}</footer>
    </main>
  );
}

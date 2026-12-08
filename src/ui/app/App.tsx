import { useMemo, useState, type ComponentType } from "react";
import type { Interpreter } from "../../domain/Interpreter";
import type { RendererProps } from "../../domain/RendererProps";
import type { SpeechLanguage } from "../../domain/SpeechLanguage";
import type { Transcriber } from "../../domain/Transcriber";
import type { GraphStore } from "../../editor/GraphStore";
import { Orchestrator } from "../../orchestrator/Orchestrator";
import { UtteranceLog } from "../../orchestrator/utterance-log/UtteranceLog";
import { FloatingPanel } from "../components/FloatingPanel";
import { ApiKeySettings } from "../features/api-key/ApiKeySettings";
import { ApiKeyStorage } from "../features/api-key/ApiKeyStorage";
import { Brand } from "../features/brand/Brand";
import { CycleStatusBar } from "../features/cycle/CycleStatusBar";
import { GraphView } from "../features/graph-view/GraphView";
import { MapFileBar } from "../features/map-file/MapFileBar";
import { PushToTalkHint } from "../features/push-to-talk/PushToTalkHint";
import { usePushToTalk } from "../features/push-to-talk/UsePushToTalk";
import { SpeechLanguageSelector } from "../features/speech-language/SpeechLanguageSelector";
import { SpeechLanguageStorage } from "../features/speech-language/SpeechLanguageStorage";
import { UtteranceLogPanel } from "../features/utterance-log/UtteranceLogPanel";
import "./App.css";

const apiKeyStorage = new ApiKeyStorage();
const speechLanguageStorage = new SpeechLanguageStorage();

export type AppProps = {
  readonly transcriber: Transcriber;
  readonly graphStore: GraphStore;
  readonly createInterpreter: (apiKey: string) => Interpreter;
  readonly Renderer: ComponentType<RendererProps>;
};

export function App({ transcriber, graphStore, createInterpreter, Renderer }: AppProps) {
  const [apiKey, setApiKey] = useState(() => apiKeyStorage.get());
  const [language, setLanguage] = useState(() => speechLanguageStorage.get());
  const supported = transcriber.isSupported();
  const hasApiKey = apiKey !== null;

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
  usePushToTalk(orchestrator, language, supported && hasApiKey);

  function saveApiKey(key: string) {
    apiKeyStorage.set(key);
    setApiKey(apiKeyStorage.get());
  }

  function changeLanguage(newLanguage: SpeechLanguage) {
    speechLanguageStorage.set(newLanguage);
    setLanguage(newLanguage);
  }

  function clearApiKey() {
    apiKeyStorage.clear();
    setApiKey(null);
  }

  return (
    <main className="app">
      <div className="app-map">
        <GraphView graphStore={graphStore} Renderer={Renderer} />
      </div>
      <header className="app-header">
        <FloatingPanel>
          <Brand />
          <MapFileBar graphStore={graphStore} orchestrator={orchestrator} />
        </FloatingPanel>
        <FloatingPanel>
          <SpeechLanguageSelector language={language} onChange={changeLanguage} />
          <ApiKeySettings apiKey={apiKey} onSave={saveApiKey} onClear={clearApiKey} />
          <UtteranceLogPanel utteranceLog={utteranceLog} />
        </FloatingPanel>
      </header>
      <footer className="app-footer">
        <PushToTalkHint supported={supported} hasApiKey={hasApiKey} />
        <CycleStatusBar orchestrator={orchestrator} />
      </footer>
    </main>
  );
}

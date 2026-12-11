import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import "./ui/theme/Fonts.css";
import "./ui/theme/Tokens.css";
import "./ui/theme/Base.css";
import { GraphStore } from "./editor/GraphStore";
import { ErrorNoticeQueue } from "./notices/ErrorNoticeQueue";
import { BrowserMapStorage } from "./editor/storage/browser/BrowserMapStorage";
import { ClaudeInterpreter } from "./interpreter/claude/ClaudeInterpreter";
import { ReactFlowRenderer } from "./renderer/react-flow/ReactFlowRenderer";
import { WebSpeechTranscriber } from "./transcriber/web-speech/WebSpeechTranscriber";
import { App } from "./ui/app/App";
import { ApiKeyStorage } from "./ui/features/api-key/ApiKeyStorage";
import { importApiKeyFromUrl } from "./ui/features/api-key/ImportApiKeyFromUrl";
import { LanguageStorage } from "./ui/features/language/LanguageStorage";
import { MicrophonePermission } from "./ui/features/microphone/MicrophonePermission";
import { createI18n } from "./ui/i18n/I18n";

const language = new LanguageStorage(navigator.language).get();
const i18n = createI18n(language);
document.documentElement.lang = language;

const inviteOutcome = importApiKeyFromUrl({
  url: location.href,
  replaceUrl: (url) => history.replaceState(history.state, "", url),
  apiKeyStorage: new ApiKeyStorage(),
});
if (inviteOutcome === "invalid") window.alert(i18n.t("invite.invalid"));

const microphonePermission = await MicrophonePermission.read({
  permissions: navigator.permissions,
  mediaDevices: navigator.mediaDevices,
});
const transcriber = new WebSpeechTranscriber();
const errorNotices = new ErrorNoticeQueue();
const graphStore = new GraphStore(new BrowserMapStorage(errorNotices));
const createInterpreter = (apiKey: string) => ClaudeInterpreter.withApiKey(apiKey);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <App
        transcriber={transcriber}
        microphonePermission={microphonePermission}
        graphStore={graphStore}
        errorNotices={errorNotices}
        createInterpreter={createInterpreter}
        Renderer={ReactFlowRenderer}
      />
    </I18nextProvider>
  </StrictMode>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./ui/theme/Fonts.css";
import "./ui/theme/Tokens.css";
import "./ui/theme/Base.css";
import { GraphStore } from "./editor/GraphStore";
import { ClaudeInterpreter } from "./interpreter/claude/ClaudeInterpreter";
import { ReactFlowRenderer } from "./renderer/react-flow/ReactFlowRenderer";
import { WebSpeechTranscriber } from "./transcriber/web-speech/WebSpeechTranscriber";
import { App } from "./ui/app/App";
import { ApiKeyStorage } from "./ui/features/api-key/ApiKeyStorage";
import { importApiKeyFromUrl } from "./ui/features/api-key/ImportApiKeyFromUrl";
import { messages } from "./ui/messages/Messages";

const inviteOutcome = importApiKeyFromUrl({
  url: location.href,
  replaceUrl: (url) => history.replaceState(history.state, "", url),
  apiKeyStorage: new ApiKeyStorage(),
});
if (inviteOutcome === "invalid") window.alert(messages.invalidInvite);

const transcriber = new WebSpeechTranscriber();
const graphStore = new GraphStore();
const createInterpreter = (apiKey: string) => ClaudeInterpreter.withApiKey(apiKey);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App
      transcriber={transcriber}
      graphStore={graphStore}
      createInterpreter={createInterpreter}
      Renderer={ReactFlowRenderer}
    />
  </StrictMode>,
);

import type { ApiKeyStorage } from "./ApiKeyStorage";

const INVITE_PARAMETER = "invite";
const ANTHROPIC_KEY_PREFIX = "sk-ant-";
const INVALID_INVITE_MESSAGE = "This invite link is invalid.";

export type ImportApiKeyFromUrlDependencies = {
  readonly url: string;
  readonly replaceUrl: (url: string) => void;
  readonly apiKeyStorage: ApiKeyStorage;
  readonly alert: (message: string) => void;
};

export function importApiKeyFromUrl({ url, replaceUrl, apiKeyStorage, alert }: ImportApiKeyFromUrlDependencies): void {
  const address = new URL(url);
  const invite = new URLSearchParams(address.hash.slice(1)).get(INVITE_PARAMETER);
  if (invite === null) return;

  const apiKey = decodeBase64Url(invite);
  if (apiKey?.startsWith(ANTHROPIC_KEY_PREFIX)) {
    apiKeyStorage.set(apiKey);
  } else {
    alert(INVALID_INVITE_MESSAGE);
  }

  address.hash = "";
  replaceUrl(address.toString());
}

function decodeBase64Url(value: string): string | null {
  try {
    return atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return null;
  }
}

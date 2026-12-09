import type { ApiKeyStorage } from "./ApiKeyStorage";

const INVITE_PARAMETER = "invite";

export type ImportApiKeyOutcome = "imported" | "invalid" | "absent";

export type ImportApiKeyFromUrlDependencies = {
  readonly url: string;
  readonly replaceUrl: (url: string) => void;
  readonly apiKeyStorage: ApiKeyStorage;
};

export function importApiKeyFromUrl({
  url,
  replaceUrl,
  apiKeyStorage,
}: ImportApiKeyFromUrlDependencies): ImportApiKeyOutcome {
  const address = new URL(url);
  const invite = new URLSearchParams(address.hash.slice(1)).get(INVITE_PARAMETER);
  if (invite === null) return "absent";

  const apiKey = decodeBase64Url(invite);
  if (apiKey) apiKeyStorage.set(apiKey);

  address.hash = "";
  replaceUrl(address.toString());
  return apiKey ? "imported" : "invalid";
}

function decodeBase64Url(value: string): string | null {
  try {
    return atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return null;
  }
}

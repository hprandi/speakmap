import { describe, expect, it } from "vitest";
import { ApiKeyStorage } from "./ApiKeyStorage";
import { importApiKeyFromUrl } from "./ImportApiKeyFromUrl";

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  } as Storage;
}

function openApp(url: string, savedKey: string | null = null) {
  const apiKeyStorage = new ApiKeyStorage(memoryStorage());
  if (savedKey !== null) apiKeyStorage.set(savedKey);
  const replacedUrls: string[] = [];
  const alerts: string[] = [];

  importApiKeyFromUrl({
    url,
    replaceUrl: (newUrl) => replacedUrls.push(newUrl),
    apiKeyStorage,
    alert: (message) => alerts.push(message),
  });

  return { savedKey: apiKeyStorage.get(), replacedUrls, alerts };
}

describe("importApiKeyFromUrl", () => {
  describe("API key from an invite link", () => {
    it("when the app opens with a valid invite, then the key is saved", () => {
      // given
      const url = "https://speakmap.app/#invite=c2stYW50LWFwaTAzLUVYRU1QTE8";

      // when
      const result = openApp(url);

      // then
      expect(result.savedKey).toBe("sk-ant-api03-EXEMPLO");
      expect(result.alerts).toEqual([]);
    });

    it("when the app opens with a valid invite, then it replaces the saved key", () => {
      // given
      const url = "https://speakmap.app/#invite=c2stYW50LWFwaTAzLU9VVFJB";

      // when
      const result = openApp(url, "sk-ant-api03-EXEMPLO");

      // then
      expect(result.savedKey).toBe("sk-ant-api03-OUTRA");
    });

    it.each([
      ["empty", ""],
      ["not base64url", "!!!"],
      ["not an Anthropic key", "aGVsbG8"],
    ])("when the app opens with an invite that is %s, then an alert says it is invalid and the saved key stays", (_case, invite) => {
      // given
      const url = `https://speakmap.app/#invite=${invite}`;

      // when
      const result = openApp(url, "sk-ant-api03-EXEMPLO");

      // then
      expect(result.alerts).toEqual(["This invite link is invalid."]);
      expect(result.savedKey).toBe("sk-ant-api03-EXEMPLO");
    });

    it("when the app opens with a valid invite, then the address loses its fragment", () => {
      // given
      const url = "http://localhost:5173/?lang=pt#invite=c2stYW50LWFwaTAzLUVYRU1QTE8";

      // when
      const result = openApp(url);

      // then
      expect(result.replacedUrls).toEqual(["http://localhost:5173/?lang=pt"]);
    });

    it("when the app opens with an invalid invite, then the address loses its fragment", () => {
      // given
      const url = "https://speakmap.app/#invite=aGVsbG8";

      // when
      const result = openApp(url);

      // then
      expect(result.replacedUrls).toEqual(["https://speakmap.app/"]);
    });

    it("when the app opens without an invite, then nothing changes", () => {
      // given
      const url = "https://speakmap.app/#other=1";

      // when
      const result = openApp(url, "sk-ant-api03-EXEMPLO");

      // then
      expect(result.savedKey).toBe("sk-ant-api03-EXEMPLO");
      expect(result.replacedUrls).toEqual([]);
      expect(result.alerts).toEqual([]);
    });
  });
});

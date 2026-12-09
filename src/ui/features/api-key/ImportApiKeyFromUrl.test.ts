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

  const outcome = importApiKeyFromUrl({
    url,
    replaceUrl: (newUrl) => replacedUrls.push(newUrl),
    apiKeyStorage,
  });

  return { outcome, savedKey: apiKeyStorage.get(), replacedUrls };
}

describe("importApiKeyFromUrl", () => {
  describe("API key from an invite link", () => {
    it("when the app opens with a valid invite, then the key is saved", () => {
      // given
      const url = "https://speakmap.app/#invite=dGVzdC1rZXk";

      // when
      const result = openApp(url);

      // then
      expect(result.savedKey).toBe("test-key");
      expect(result.outcome).toBe("imported");
    });

    it("when the app opens with a valid invite, then it replaces the saved key", () => {
      // given
      const url = "https://speakmap.app/#invite=b3RoZXIta2V5";

      // when
      const result = openApp(url, "test-key");

      // then
      expect(result.savedKey).toBe("other-key");
    });

    it.each([
      ["empty", ""],
      ["not base64url", "!!!"],
    ])("when the app opens with an invite that is %s, then the import is invalid and the saved key stays", (_case, invite) => {
      // given
      const url = `https://speakmap.app/#invite=${invite}`;

      // when
      const result = openApp(url, "test-key");

      // then
      expect(result.outcome).toBe("invalid");
      expect(result.savedKey).toBe("test-key");
    });

    it("when the app opens with a valid invite, then the address loses its fragment", () => {
      // given
      const url = "http://localhost:5173/?lang=pt#invite=dGVzdC1rZXk";

      // when
      const result = openApp(url);

      // then
      expect(result.replacedUrls).toEqual(["http://localhost:5173/?lang=pt"]);
    });

    it("when the app opens with an invalid invite, then the address loses its fragment", () => {
      // given
      const url = "https://speakmap.app/#invite=!!!";

      // when
      const result = openApp(url);

      // then
      expect(result.replacedUrls).toEqual(["https://speakmap.app/"]);
    });

    it("when the app opens without an invite, then nothing changes", () => {
      // given
      const url = "https://speakmap.app/#other=1";

      // when
      const result = openApp(url, "test-key");

      // then
      expect(result.savedKey).toBe("test-key");
      expect(result.replacedUrls).toEqual([]);
      expect(result.outcome).toBe("absent");
    });
  });
});

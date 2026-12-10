import { describe, expect, it } from "vitest";
import { LanguageStorage } from "./LanguageStorage";

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  } as Storage;
}

describe("LanguageStorage", () => {
  describe("Language selection", () => {
    it("when a language is chosen, then a new instance on the same storage reads it back", () => {
      // given
      const storage = memoryStorage();

      // when
      new LanguageStorage("en-US", storage).set("pt-BR");

      // then
      expect(new LanguageStorage("en-US", storage).get()).toBe("pt-BR");
    });
  });

  describe("Default language from the browser", () => {
    it("when nothing is stored, then the language is the default for the browser language", () => {
      // given
      const storage = memoryStorage();

      // when
      const language = new LanguageStorage("pt-BR", storage).get();

      // then
      expect(language).toBe("pt-BR");
    });

    it("when English was chosen, then it wins over a Portuguese browser", () => {
      // given
      const storage = memoryStorage();
      new LanguageStorage("pt-BR", storage).set("en-US");

      // when
      const language = new LanguageStorage("pt-BR", storage).get();

      // then
      expect(language).toBe("en-US");
    });

    it("when the stored value is not a supported language, then the language is the default for the browser language", () => {
      // given
      const storage = memoryStorage();
      storage.setItem("speakmap.language", "fr-FR");

      // when
      const language = new LanguageStorage("pt-BR", storage).get();

      // then
      expect(language).toBe("pt-BR");
    });

    it("when only the old speech language setting is stored, then it is ignored", () => {
      // given
      const storage = memoryStorage();
      storage.setItem("speakmap.speechLanguage", "pt-BR");

      // when
      const language = new LanguageStorage("en-US", storage).get();

      // then
      expect(language).toBe("en-US");
    });
  });
});

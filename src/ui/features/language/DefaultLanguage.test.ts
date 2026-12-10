import { describe, expect, it } from "vitest";
import { defaultLanguage } from "./DefaultLanguage";

describe("defaultLanguage", () => {
  describe("Default language from the browser", () => {
    it("when the browser prefers Brazilian Portuguese, then the language is pt-BR", () => {
      // given
      const browserLanguage = "pt-BR";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("pt-BR");
    });

    it("when the browser prefers another Portuguese, then the language is pt-BR", () => {
      // given
      const browserLanguage = "pt-PT";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("pt-BR");
    });

    it("when the browser prefers Portuguese without a region, then the language is pt-BR", () => {
      // given
      const browserLanguage = "pt";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("pt-BR");
    });

    it("when the browser writes Portuguese in another case, then the language is pt-BR", () => {
      // given
      const browserLanguage = "PT-br";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("pt-BR");
    });

    it("when the browser prefers another language, then the language is en-US", () => {
      // given
      const browserLanguage = "fr-FR";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("en-US");
    });

    it("when the browser gives no language, then the language is en-US", () => {
      // given
      const browserLanguage = "";

      // when
      const language = defaultLanguage(browserLanguage);

      // then
      expect(language).toBe("en-US");
    });
  });
});

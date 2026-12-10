import { describe, expect, it } from "vitest";
import enUS from "./locales/en-US/translation.json";
import ptBR from "./locales/pt-BR/translation.json";

type Texts = { readonly [key: string]: string | Texts };

function flatten(texts: Texts, prefix = ""): Map<string, string> {
  const flat = new Map<string, string>();
  for (const [key, value] of Object.entries(texts)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (typeof value === "string") flat.set(path, value);
    else for (const [nestedPath, text] of flatten(value, path)) flat.set(nestedPath, text);
  }
  return flat;
}

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]).sort();
}

describe("Translations", () => {
  describe("Text written by the app is translated", () => {
    it("when the translations load, then pt-BR has exactly the keys of en-US", () => {
      // given
      const english = flatten(enUS);

      // when
      const portuguese = flatten(ptBR);

      // then
      expect([...portuguese.keys()].sort()).toEqual([...english.keys()].sort());
    });

    it("when the translations load, then no text is empty", () => {
      // given
      const translations = [flatten(enUS), flatten(ptBR)];

      // when
      const emptyKeys = translations.flatMap((texts) =>
        [...texts].filter(([, text]) => text.trim() === "").map(([key]) => key),
      );

      // then
      expect(emptyKeys).toEqual([]);
    });

    it("when the translations load, then each pt-BR text has the placeholders of its English text", () => {
      // given
      const english = flatten(enUS);
      const portuguese = flatten(ptBR);

      // when
      const mismatched = [...english].filter(
        ([key, text]) => JSON.stringify(placeholdersOf(text)) !== JSON.stringify(placeholdersOf(portuguese.get(key) ?? "")),
      );

      // then
      expect(mismatched.map(([key]) => key)).toEqual([]);
    });
  });
});

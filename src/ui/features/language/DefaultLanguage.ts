import type { Language } from "../../../domain/Language";

export function defaultLanguage(browserLanguage: string): Language {
  return browserLanguage.toLowerCase().startsWith("pt") ? "pt-BR" : "en-US";
}

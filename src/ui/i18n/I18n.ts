import { createInstance, type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import type { Language } from "../../domain/Language";
import enUS from "./locales/en-US/translation.json";
import ptBR from "./locales/pt-BR/translation.json";

export function createI18n(language: Language): i18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: "en-US",
    resources: {
      "en-US": { translation: enUS },
      "pt-BR": { translation: ptBR },
    },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}

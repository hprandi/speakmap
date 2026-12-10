import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Language } from "../../../domain/Language";
import { LanguageStorage } from "./LanguageStorage";

export function useAppLanguage(): readonly [Language, (language: Language) => void] {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState(() => i18n.language as Language);

  function changeLanguage(newLanguage: Language) {
    new LanguageStorage(navigator.language).set(newLanguage);
    void i18n.changeLanguage(newLanguage);
    document.documentElement.lang = newLanguage;
    setLanguage(newLanguage);
  }

  return [language, changeLanguage];
}

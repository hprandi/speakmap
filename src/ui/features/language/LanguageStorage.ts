import type { Language } from "../../../domain/Language";
import { defaultLanguage } from "./DefaultLanguage";

const STORAGE_KEY = "speakmap.language";
const LANGUAGES: readonly Language[] = ["en-US", "pt-BR"];

export class LanguageStorage {
  private readonly browserLanguage: string;
  private readonly storage: Storage;

  constructor(browserLanguage: string, storage: Storage = localStorage) {
    this.browserLanguage = browserLanguage;
    this.storage = storage;
  }

  get(): Language {
    const stored = this.storage.getItem(STORAGE_KEY);
    return LANGUAGES.find((language) => language === stored) ?? defaultLanguage(this.browserLanguage);
  }

  set(language: Language): void {
    this.storage.setItem(STORAGE_KEY, language);
  }
}

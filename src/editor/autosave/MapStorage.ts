const STORAGE_KEY = "speakmap.map";

export class MapStorage {
  private readonly storage: Storage;

  constructor(storage: Storage = localStorage) {
    this.storage = storage;
  }

  get(): string | null {
    return this.storage.getItem(STORAGE_KEY);
  }

  set(text: string): void {
    this.storage.setItem(STORAGE_KEY, text);
  }
}

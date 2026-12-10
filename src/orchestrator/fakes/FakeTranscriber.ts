import type { Language } from "../../domain/Language";
import type { Transcriber } from "../../domain/Transcriber";
import { deferred } from "./Deferred";

export class FakeTranscriber implements Transcriber {
  startedWith: Language[] = [];
  stopCount = 0;
  cancelCount = 0;
  transcript = deferred<string>();

  isSupported(): boolean {
    return true;
  }
  start(language: Language): void {
    this.startedWith.push(language);
  }
  stop(): Promise<string> {
    this.stopCount += 1;
    return this.transcript.promise;
  }
  cancel(): void {
    this.cancelCount += 1;
  }
}

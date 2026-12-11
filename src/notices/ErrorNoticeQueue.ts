import type { ErrorNotice } from "../domain/ErrorNotice";

export type ErrorNoticeListener = (notice: ErrorNotice) => void;

export class ErrorNoticeQueue {
  private pending: ErrorNotice[] = [];
  private readonly listeners = new Set<ErrorNoticeListener>();

  publish(notice: ErrorNotice): void {
    if (this.listeners.size === 0) {
      this.pending.push(notice);
      return;
    }
    for (const listener of this.listeners) listener(notice);
  }

  subscribe(listener: ErrorNoticeListener): () => void {
    this.listeners.add(listener);
    const pending = this.pending;
    this.pending = [];
    for (const notice of pending) listener(notice);
    return () => this.listeners.delete(listener);
  }
}

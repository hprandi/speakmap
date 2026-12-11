import type { ErrorNotice } from "../domain/ErrorNotice";

export type ErrorNoticeListener = () => void;

export class ErrorNoticeQueue {
  private pending: ErrorNotice[] = [];
  private readonly listeners = new Set<ErrorNoticeListener>();

  publish(notice: ErrorNotice): void {
    this.pending.push(notice);
    for (const listener of this.listeners) listener();
  }

  take(): readonly ErrorNotice[] {
    const notices = this.pending;
    this.pending = [];
    return notices;
  }

  subscribe(listener: ErrorNoticeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

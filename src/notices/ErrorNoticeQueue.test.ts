import { describe, expect, it } from "vitest";
import type { ErrorNotice } from "../domain/ErrorNotice";
import { ErrorNoticeQueue } from "./ErrorNoticeQueue";

const restoreFailed: ErrorNotice = { type: "map-restore-failed", failure: { code: "newer-version" } };
const storeFailed: ErrorNotice = { type: "map-store-failed" };

function observe(queue: ErrorNoticeQueue) {
  const received: ErrorNotice[] = [];
  const unsubscribe = queue.subscribe((notice) => received.push(notice));
  return { received, unsubscribe };
}

describe("ErrorNoticeQueue", () => {
  describe("Invalid stored map is discarded", () => {
    it("when a notice is published before anyone observes, then the first observer receives it", () => {
      // given
      const queue = new ErrorNoticeQueue();
      queue.publish(restoreFailed);

      // when
      const { received } = observe(queue);

      // then
      expect(received).toEqual([restoreFailed]);
    });

    it("when a notice was delivered, then a later observer does not receive it", () => {
      // given
      const queue = new ErrorNoticeQueue();
      queue.publish(restoreFailed);
      observe(queue).unsubscribe();

      // when
      const { received } = observe(queue);

      // then
      expect(received).toEqual([]);
    });
  });

  describe("A failed write is reported once", () => {
    it("when a notice is published, then observers receive it", () => {
      // given
      const queue = new ErrorNoticeQueue();
      const { received } = observe(queue);

      // when
      queue.publish(storeFailed);

      // then
      expect(received).toEqual([storeFailed]);
    });

    it("when an observer unsubscribes, then it no longer receives notices", () => {
      // given
      const queue = new ErrorNoticeQueue();
      const { received, unsubscribe } = observe(queue);
      queue.publish(storeFailed);

      // when
      unsubscribe();
      queue.publish(storeFailed);

      // then
      expect(received).toEqual([storeFailed]);
    });
  });
});

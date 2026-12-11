import { describe, expect, it } from "vitest";
import type { ErrorNotice } from "../domain/ErrorNotice";
import { ErrorNoticeQueue } from "./ErrorNoticeQueue";

const restoreFailed: ErrorNotice = { type: "map-restore-failed", failure: { code: "newer-version" } };
const storeFailed: ErrorNotice = { type: "map-store-failed", detail: "The quota has been exceeded." };

describe("ErrorNoticeQueue", () => {
  describe("Invalid stored map is discarded", () => {
    it("when a notice is published before anyone observes, then it is taken later", () => {
      // given
      const queue = new ErrorNoticeQueue();
      queue.publish(restoreFailed);

      // when
      const notices = queue.take();

      // then
      expect(notices).toEqual([restoreFailed]);
    });
  });

  describe("A failed write is reported once", () => {
    it("when notices were taken, then they are not taken again", () => {
      // given
      const queue = new ErrorNoticeQueue();
      queue.publish(storeFailed);
      queue.take();

      // when
      const notices = queue.take();

      // then
      expect(notices).toEqual([]);
    });

    it("when a notice is published, then observers are told and can take it", () => {
      // given
      const queue = new ErrorNoticeQueue();
      const taken: ErrorNotice[] = [];
      queue.subscribe(() => taken.push(...queue.take()));

      // when
      queue.publish(storeFailed);

      // then
      expect(taken).toEqual([storeFailed]);
    });

    it("when an observer unsubscribes, then it is no longer told", () => {
      // given
      const queue = new ErrorNoticeQueue();
      let told = 0;
      const unsubscribe = queue.subscribe(() => told++);
      queue.publish(storeFailed);

      // when
      unsubscribe();
      queue.publish(storeFailed);

      // then
      expect(told).toBe(1);
    });
  });
});

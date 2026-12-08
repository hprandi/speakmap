import { describe, expect, it } from "vitest";
import { defaultMapFileName } from "./MapFileName";

describe("defaultMapFileName", () => {
  describe("User chooses the file name", () => {
    it("when a map is saved, then the default name has the local date and 24-hour time", () => {
      // given
      const date = new Date(2026, 11, 8, 14, 30);

      // when
      const name = defaultMapFileName(date);

      // then
      expect(name).toBe("speakmap-2026-12-08-14-30.json");
    });

    it("when the date and time have single digits, then they are padded with zeros", () => {
      // given
      const date = new Date(2026, 0, 5, 9, 7);

      // when
      const name = defaultMapFileName(date);

      // then
      expect(name).toBe("speakmap-2026-01-05-09-07.json");
    });
  });
});

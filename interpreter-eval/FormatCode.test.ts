import { describe, expect, it } from "vitest";
import { formatCode } from "./FormatCode";

describe("formatCode", () => {
  describe("Each eval run is saved", () => {
    it("when a code has no data, then only its name is written", () => {
      // given
      const code = { code: "network" };

      // when
      const text = formatCode(code);

      // then
      expect(text).toBe("network");
    });

    it("when a code has data, then its name is followed by the data as JSON", () => {
      // given
      const code = { code: "multiple-roots", nodeIds: [1, 4] };

      // when
      const text = formatCode(code);

      // then
      expect(text).toBe('multiple-roots {"nodeIds":[1,4]}');
    });

    it("when a code's data has no value, then only its name is written", () => {
      // given
      const code = { code: "api-error", status: undefined };

      // when
      const text = formatCode(code);

      // then
      expect(text).toBe("api-error");
    });
  });
});

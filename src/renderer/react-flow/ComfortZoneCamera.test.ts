import { describe, expect, it } from "vitest";
import { ComfortZoneCamera, type AreaSize, type Viewport } from "./ComfortZoneCamera";

const camera = new ComfortZoneCamera(0.7);
const area: AreaSize = { width: 1000, height: 800 };
const originInTheMiddle: Viewport = { x: 500, y: 400, zoom: 1 };

describe("ComfortZoneCamera", () => {
  describe("Camera keeps the focused node in view", () => {
    it("when the map is first drawn, then the root is in the middle of the map area", () => {
      // given
      const root = { x: -50, y: -15, width: 100, height: 30 };

      // when
      const viewport = camera.centerOn(root, area, 1);

      // then
      expect(viewport).toEqual({ x: 500, y: 400, zoom: 1 });
    });

    it("when the focused node is inside the comfort zone, then the view does not move", () => {
      // given
      const focused = { x: 0, y: 0, width: 100, height: 30 };

      // when
      const viewport = camera.follow(originInTheMiddle, area, focused);

      // then
      expect(viewport).toBeUndefined();
    });

    it.each([
      ["right of", { x: 400, y: 0, width: 100, height: 30 }, { x: 50, y: 385, zoom: 1 }],
      ["left of", { x: -500, y: 0, width: 100, height: 30 }, { x: 950, y: 385, zoom: 1 }],
      ["above", { x: 0, y: -350, width: 100, height: 30 }, { x: 450, y: 735, zoom: 1 }],
      ["below", { x: 0, y: 300, width: 100, height: 30 }, { x: 450, y: 85, zoom: 1 }],
    ])("when the focused node is %s the comfort zone, then the view centers on it", (_side, focused, expected) => {
      // when
      const viewport = camera.follow(originInTheMiddle, area, focused);

      // then
      expect(viewport).toEqual(expected);
    });

    it("when the focused node crosses the edge of the comfort zone, then the view centers on it", () => {
      // given
      const focused = { x: 300, y: 0, width: 100, height: 30 };

      // when
      const viewport = camera.follow(originInTheMiddle, area, focused);

      // then
      expect(viewport).toEqual({ x: 150, y: 385, zoom: 1 });
    });

    it("when the view is zoomed out and the focused node leaves the zone, then the view centers on it at the same zoom", () => {
      // given
      const zoomedOut = { x: 500, y: 400, zoom: 0.5 };
      const focused = { x: 800, y: 0, width: 100, height: 30 };

      // when
      const viewport = camera.follow(zoomedOut, area, focused);

      // then
      expect(viewport).toEqual({ x: 75, y: 392.5, zoom: 0.5 });
    });
  });
});

import { describe, expect, it } from "vitest";
import { ComfortZoneCamera, type AreaSize, type MapRect, type Viewport } from "./ComfortZoneCamera";

const camera = new ComfortZoneCamera(0.7);
const area: AreaSize = { width: 1000, height: 800 };
const root: MapRect = { x: -50, y: -15, width: 100, height: 30 };
const rootInTheMiddle: Viewport = { x: 500, y: 400, zoom: 1 };

describe("ComfortZoneCamera", () => {
  describe("Camera keeps the focused node in view", () => {
    it("when the map is first drawn, then the root is in the middle of the map area without animation", () => {
      // when
      const move = camera.decideMove(root, root, area, undefined);

      // then
      expect(move).toEqual({ viewport: { x: 500, y: 400, zoom: 1 }, animated: false });
    });

    it("when a map is first drawn with its focus outside the comfort zone, then the focus is in the middle without animation", () => {
      // given
      const focus = { x: 400, y: 0, width: 100, height: 30 };

      // when
      const move = camera.decideMove(root, focus, area, undefined);

      // then
      expect(move).toEqual({ viewport: { x: 50, y: 385, zoom: 1 }, animated: false });
    });

    it("when the focused node is inside the comfort zone, then the view does not move", () => {
      // given
      const focus = { x: 0, y: 0, width: 100, height: 30 };

      // when
      const move = camera.decideMove(root, focus, area, rootInTheMiddle);

      // then
      expect(move).toBeUndefined();
    });

    it.each([
      ["right of", { x: 400, y: 0, width: 100, height: 30 }, { x: 50, y: 385, zoom: 1 }],
      ["left of", { x: -500, y: 0, width: 100, height: 30 }, { x: 950, y: 385, zoom: 1 }],
      ["above", { x: 0, y: -350, width: 100, height: 30 }, { x: 450, y: 735, zoom: 1 }],
      ["below", { x: 0, y: 300, width: 100, height: 30 }, { x: 450, y: 85, zoom: 1 }],
    ])("when the focused node is %s the comfort zone, then the view centers on it with animation", (_side, focus, expected) => {
      // when
      const move = camera.decideMove(root, focus, area, rootInTheMiddle);

      // then
      expect(move).toEqual({ viewport: expected, animated: true });
    });

    it("when the focused node crosses the edge of the comfort zone, then the view centers on it", () => {
      // given
      const focus = { x: 300, y: 0, width: 100, height: 30 };

      // when
      const move = camera.decideMove(root, focus, area, rootInTheMiddle);

      // then
      expect(move).toEqual({ viewport: { x: 150, y: 385, zoom: 1 }, animated: true });
    });

    it("when the view is zoomed out and the focused node leaves the zone, then the view centers on it at the same zoom", () => {
      // given
      const zoomedOut = { x: 500, y: 400, zoom: 0.5 };
      const focus = { x: 800, y: 0, width: 100, height: 30 };

      // when
      const move = camera.decideMove(root, focus, area, zoomedOut);

      // then
      expect(move).toEqual({ viewport: { x: 75, y: 392.5, zoom: 0.5 }, animated: true });
    });
  });
});

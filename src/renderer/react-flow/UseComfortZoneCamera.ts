import { useReactFlow } from "@xyflow/react";
import { useEffect, useRef, type RefObject } from "react";
import type { Graph } from "../../domain/Graph";
import { ComfortZoneCamera, type MapRect } from "./ComfortZoneCamera";
import type { NodePlacement, NodeSize } from "./QuadrantLayout";

const CAMERA_TRANSITION_MS = 300;
const COMFORT_ZONE_FRACTION = 0.7;
const camera = new ComfortZoneCamera(COMFORT_ZONE_FRACTION);

export function useComfortZoneCamera(
  graph: Graph,
  placements: ReadonlyMap<number, NodePlacement>,
  sizes: ReadonlyMap<number, NodeSize>,
  containerRef: RefObject<HTMLElement | null>,
) {
  const isMapRendered = useRef(false);
  const { getViewport, setViewport } = useReactFlow();

  useEffect(() => {
    const container = containerRef.current;
    const root = graph.nodes.find((node) => node.parentId === undefined);
    const allNodesHaveSizes = graph.nodes.every((node) => sizes.has(node.id));
    if (container === null || root === undefined || !allNodesHaveSizes) return;

    const area = { width: container.clientWidth, height: container.clientHeight };
    const focusId = graph.focusId ?? root.id;
    const currentViewport = isMapRendered.current ? getViewport() : undefined;

    const move = camera.decideMove(rectOf(root.id, placements, sizes), rectOf(focusId, placements, sizes), area, currentViewport);
    isMapRendered.current = true;
    if (move !== undefined) void setViewport(move.viewport, { duration: move.animated ? CAMERA_TRANSITION_MS : 0 });
  }, [graph, placements, sizes, containerRef, getViewport, setViewport]);
}

function rectOf(id: number, placements: ReadonlyMap<number, NodePlacement>, sizes: ReadonlyMap<number, NodeSize>): MapRect {
  const placement = placements.get(id)!;
  const size = sizes.get(id)!;
  return { x: placement.x, y: placement.y, width: size.width, height: size.height };
}

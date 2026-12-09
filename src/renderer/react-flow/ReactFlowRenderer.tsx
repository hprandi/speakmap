import {
  Background,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type NodeChangeset,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Graph } from "../../domain/Graph";
import type { RendererProps } from "../../domain/RendererProps";
import { ComfortZoneCamera, type MapRect } from "./ComfortZoneCamera";
import { MapNode, type MapFlowNode } from "./MapNode";
import { QuadrantLayout, type NodePlacement, type NodeSize } from "./QuadrantLayout";
import "./ReactFlowRenderer.css";

const layout = new QuadrantLayout();
const camera = new ComfortZoneCamera(0.7);
const nodeTypes = { map: MapNode };
const CAMERA_TRANSITION_MS = 300;

export function ReactFlowRenderer({ graph }: RendererProps) {
  return (
    <ReactFlowProvider>
      <MapCanvas graph={graph} />
    </ReactFlowProvider>
  );
}

function MapCanvas({ graph }: RendererProps) {
  const [sizes, setSizes] = useState<ReadonlyMap<number, NodeSize>>(new Map());
  const containerRef = useRef<HTMLDivElement>(null);
  const hasCenteredRoot = useRef(false);
  const { getViewport, setViewport } = useReactFlow();

  const placements = useMemo(() => layout.place(graph, sizes), [graph, sizes]);
  const nodes = useMemo(() => toFlowNodes(graph, placements, sizes), [graph, placements, sizes]);
  const edges = useMemo(() => toFlowEdges(graph, placements), [graph, placements]);

  const onNodesChange = useCallback((changes: NodeChangeset<MapFlowNode>) => {
    setSizes((previous) => withMeasuredSizes(previous, changes));
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || !graph.nodes.every((node) => sizes.has(node.id))) return;
    const area = { width: container.clientWidth, height: container.clientHeight };

    if (!hasCenteredRoot.current) {
      const root = graph.nodes.find((node) => node.parentId === undefined);
      if (root === undefined) return;
      hasCenteredRoot.current = true;
      const rootView = camera.centerOn(rectOf(root.id, placements, sizes), area, 1);
      const focusView =
        graph.focusId === undefined ? undefined : camera.follow(rootView, area, rectOf(graph.focusId, placements, sizes));
      void setViewport(focusView ?? rootView);
      return;
    }

    if (graph.focusId === undefined) return;
    const next = camera.follow(getViewport(), area, rectOf(graph.focusId, placements, sizes));
    if (next !== undefined) void setViewport(next, { duration: CAMERA_TRANSITION_MS });
  }, [graph, placements, sizes, getViewport, setViewport]);

  return (
    <div className="map-renderer" ref={containerRef}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        panActivationKeyCode={null}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode={null}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1.2} />
      </ReactFlow>
    </div>
  );
}

function toFlowNodes(
  graph: Graph,
  placements: ReadonlyMap<number, NodePlacement>,
  sizes: ReadonlyMap<number, NodeSize>,
): MapFlowNode[] {
  return graph.nodes.flatMap((node) => {
    const placement = placements.get(node.id);
    if (placement === undefined) return [];
    return [
      {
        id: String(node.id),
        type: "map",
        position: { x: placement.x, y: placement.y },
        measured: sizes.get(node.id),
        data: { id: node.id, text: node.text, side: placement.side, focused: node.id === graph.focusId },
      },
    ];
  });
}

function toFlowEdges(graph: Graph, placements: ReadonlyMap<number, NodePlacement>): Edge[] {
  return graph.nodes.flatMap((node) => {
    if (node.parentId === undefined) return [];
    const onLeft = placements.get(node.id)?.side === "left";
    return [
      {
        id: `${node.parentId}-${node.id}`,
        source: String(node.parentId),
        target: String(node.id),
        sourceHandle: onLeft ? "left-source" : "right-source",
        targetHandle: onLeft ? "right-target" : "left-target",
      },
    ];
  });
}

function withMeasuredSizes(
  previous: ReadonlyMap<number, NodeSize>,
  changes: NodeChangeset<MapFlowNode>,
): ReadonlyMap<number, NodeSize> {
  let next: Map<number, NodeSize> | undefined;
  for (const change of changes.toArray()) {
    if (change.type !== "dimensions" || change.dimensions === undefined) continue;
    const id = Number(change.id);
    const { width, height } = change.dimensions;
    const known = previous.get(id);
    if (known?.width === width && known?.height === height) continue;
    next ??= new Map(previous);
    next.set(id, { width, height });
  }
  return next ?? previous;
}

function rectOf(id: number, placements: ReadonlyMap<number, NodePlacement>, sizes: ReadonlyMap<number, NodeSize>): MapRect {
  const placement = placements.get(id)!;
  const size = sizes.get(id)!;
  return { x: placement.x, y: placement.y, width: size.width, height: size.height };
}

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { NodeSide } from "./QuadrantLayout";

export type MapNodeData = {
  readonly id: number;
  readonly text: string;
  readonly side: NodeSide;
  readonly focused: boolean;
};

export type MapFlowNode = Node<MapNodeData, "map">;

export function MapNode({ data }: NodeProps<MapFlowNode>) {
  const className = data.focused ? "map-node map-node-focused" : "map-node";
  return (
    <div className={className}>
      <Handle type="target" position={Position.Left} id="left-target" isConnectable={false} />
      <Handle type="source" position={Position.Left} id="left-source" isConnectable={false} />
      <Handle type="target" position={Position.Right} id="right-target" isConnectable={false} />
      <Handle type="source" position={Position.Right} id="right-source" isConnectable={false} />
      <span className="map-node-label">{data.id}</span>
      <span className="map-node-text">{data.text}</span>
    </div>
  );
}

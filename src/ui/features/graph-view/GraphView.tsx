import type { ComponentType } from "react";
import type { RendererProps } from "../../../domain/RendererProps";
import type { GraphStore } from "../../../editor/GraphStore";
import { RendererErrorBoundary } from "./RendererErrorBoundary";
import { useGraphStoreState } from "../../hooks/UseGraphStoreState";
import "./GraphView.css";

type GraphViewProps = {
  readonly graphStore: GraphStore;
  readonly Renderer: ComponentType<RendererProps>;
  readonly showEmptyHint: boolean;
};

/** The renderer slot: the hint and the error message stay here when the renderer is replaced (design D7). */
export function GraphView({ graphStore, Renderer, showEmptyHint }: GraphViewProps) {
  const { graph } = useGraphStoreState(graphStore);
  const isEmpty = graph.nodes.length === 0;

  return (
    <section className={isEmpty ? "graph-view" : "graph-view graph-view-drawn"} aria-label="Mind map">
      {isEmpty ? (
        showEmptyHint && <p className="graph-view-hint">Hold Space and speak to add your first idea.</p>
      ) : (
        <RendererErrorBoundary resetKey={graph}>
          <Renderer graph={graph} />
        </RendererErrorBoundary>
      )}
    </section>
  );
}

import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const { graph } = useGraphStoreState(graphStore);
  const isEmpty = graph.nodes.length === 0;

  return (
    <section className={isEmpty ? "graph-view" : "graph-view graph-view-drawn"} aria-label={t("graphView.map")}>
      {isEmpty ? (
        showEmptyHint && <p className="graph-view-hint">{t("graphView.emptyHint")}</p>
      ) : (
        <RendererErrorBoundary resetKey={graph} failureText={t("graphView.drawFailed")}>
          <Renderer graph={graph} />
        </RendererErrorBoundary>
      )}
    </section>
  );
}

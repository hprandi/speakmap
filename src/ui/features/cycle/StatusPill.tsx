import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import { useOrchestratorState } from "../../hooks/UseOrchestratorState";
import { statusPillContent, type StatusPillTone } from "./StatusPillContent";
import "./StatusPill.css";

type StatusPillProps = {
  readonly orchestrator: Orchestrator;
};

export function StatusPill({ orchestrator }: StatusPillProps) {
  const { tone, label, detail, keyHint } = statusPillContent(useOrchestratorState(orchestrator));
  const rowRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState<number>();

  useLayoutEffect(() => {
    if (rowRef.current !== null) setRowWidth(rowRef.current.offsetWidth);
  }, [tone, label, detail, keyHint]);

  return (
    <div className="status-pill" data-tone={tone} style={rowWidthStyle(rowWidth)} aria-live="polite">
      <div ref={rowRef} className="status-pill-row">
        <span className="status-pill-indicator" aria-hidden="true">
          <ToneIndicator tone={tone} />
        </span>
        <div key={`${tone}:${detail}`} className="status-pill-content">
          {label !== "" && <span className="status-pill-label">{label}</span>}
          {detail !== "" && <span className="status-pill-detail">{detail}</span>}
        </div>
        {keyHint === "Space" && <kbd className="status-pill-key">Space</kbd>}
        {keyHint === "Esc" && (
          <button type="button" className="status-pill-cancel" aria-label="Cancel (Esc)" onClick={() => orchestrator.cancel()}>
            <kbd className="status-pill-key">Esc</kbd>
          </button>
        )}
      </div>
    </div>
  );
}

function rowWidthStyle(rowWidth: number | undefined): CSSProperties | undefined {
  if (rowWidth === undefined) return undefined;
  return { "--status-pill-row-width": `${rowWidth}px` } as CSSProperties;
}

function ToneIndicator({ tone }: { readonly tone: StatusPillTone }) {
  switch (tone) {
    case "idle":
      return <span className="status-pill-dot" />;
    case "listening":
      return <WaveBars />;
    case "transcribing":
    case "mapping":
      return <PulsingDots />;
    case "error":
      return <ErrorIcon />;
  }
}

function WaveBars() {
  return (
    <span className="status-pill-wave">
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

function PulsingDots() {
  return (
    <span className="status-pill-pulse">
      <span />
      <span />
      <span />
    </span>
  );
}

function ErrorIcon() {
  return (
    <svg className="status-pill-error-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5 M12 16.5v.5" />
    </svg>
  );
}

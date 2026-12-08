import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import errorIcon from "../../assets/icons/error.svg";
import { Icon } from "../../components/Icon";
import type { StatusPillTone } from "./StatusPillState";
import { useStatusPillState } from "./UseStatusPillState";
import "./StatusPill.css";

type StatusPillProps = {
  readonly orchestrator: Orchestrator;
};

export function StatusPill({ orchestrator }: StatusPillProps) {
  const { tone, label, detail, keyHint } = useStatusPillState(orchestrator);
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
      return <Icon src={errorIcon} size={20} className="status-pill-error-icon" />;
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

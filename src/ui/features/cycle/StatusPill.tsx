import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import errorIcon from "../../assets/icons/error.svg";
import { Icon } from "../../components/Icon";
import { messages } from "../../messages/Messages";
import type { StatusPillDetail, StatusPillTone } from "./StatusPillState";
import { useStatusPillState } from "./UseStatusPillState";
import "./StatusPill.css";

type StatusPillProps = {
  readonly orchestrator: Orchestrator;
};

export function StatusPill({ orchestrator }: StatusPillProps) {
  const { tone, detail: detailState, keyHint } = useStatusPillState(orchestrator);
  const label = messages.statusPillTone[tone];
  const detail = detailText(detailState);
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
        {keyHint === "space" && <kbd className="status-pill-key">{messages.key.space}</kbd>}
        {keyHint === "escape" && (
          <button
            type="button"
            className="status-pill-cancel"
            aria-label={`Cancel (${messages.key.escape})`}
            onClick={() => orchestrator.cancel()}
          >
            <kbd className="status-pill-key">{messages.key.escape}</kbd>
          </button>
        )}
      </div>
    </div>
  );
}

function detailText(detail: StatusPillDetail): string {
  switch (detail.kind) {
    case "none":
      return "";
    case "hint":
      return messages.statusPillHint;
    case "transcript":
      return detail.text;
    case "failure":
      return messages.failure(detail.failure);
  }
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

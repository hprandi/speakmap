import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { Orchestrator } from "../../../orchestrator/Orchestrator";
import errorIcon from "../../assets/icons/error.svg";
import { Icon } from "../../components/Icon";
import { orchestratorFailureToMessage } from "../../messages/OrchestratorFailureToMessage";
import type { StatusPillDetail, StatusPillTone } from "./StatusPillState";
import { useStatusPillState } from "./UseStatusPillState";
import "./StatusPill.css";

const TONE_KEYS = {
  idle: "statusPill.idle",
  listening: "statusPill.listening",
  transcribing: "statusPill.transcribing",
  mapping: "statusPill.mapping",
} as const satisfies Record<Exclude<StatusPillTone, "error">, string>;

type StatusPillProps = {
  readonly orchestrator: Orchestrator;
};

export function StatusPill({ orchestrator }: StatusPillProps) {
  const { tone, detail: detailState, keyHint } = useStatusPillState(orchestrator);
  const { t } = useTranslation();
  const label = tone === "error" ? "" : t(TONE_KEYS[tone]);
  const detail = detailText(detailState, t);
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
        {keyHint === "space" && <kbd className="status-pill-key">{t("keys.space")}</kbd>}
        {keyHint === "escape" && (
          <button
            type="button"
            className="status-pill-cancel"
            aria-label={t("statusPill.cancel", { key: t("keys.escape") })}
            onClick={() => orchestrator.cancel()}
          >
            <kbd className="status-pill-key">{t("keys.escape")}</kbd>
          </button>
        )}
      </div>
    </div>
  );
}

function detailText(detail: StatusPillDetail, t: TFunction): string {
  switch (detail.kind) {
    case "none":
      return "";
    case "hint":
      return t("statusPill.hint");
    case "transcript":
      return detail.text;
    case "failure":
      return orchestratorFailureToMessage(detail.failure, t);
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

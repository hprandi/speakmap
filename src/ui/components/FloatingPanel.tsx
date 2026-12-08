import type { ReactNode } from "react";
import "./FloatingPanel.css";

type FloatingPanelProps = {
  readonly children: ReactNode;
};

export function FloatingPanel({ children }: FloatingPanelProps) {
  return <div className="floating-panel">{children}</div>;
}

import type { CSSProperties } from "react";
import "./Icon.css";

type IconProps = {
  readonly src: string;
  readonly size: number;
  readonly className?: string;
};

/** Paints the icon file in the current text color. */
export function Icon({ src, size, className }: IconProps) {
  const style: CSSProperties = { width: size, height: size, maskImage: `url("${src}")` };
  return <span className={className === undefined ? "icon" : `icon ${className}`} style={style} aria-hidden="true" />;
}

import { useId, type ReactNode } from "react";
import "./MapCard.css";

type MapCardProps = {
  readonly title: string;
  readonly children: ReactNode;
};

export function MapCard({ title, children }: MapCardProps) {
  const titleId = useId();

  return (
    <section className="map-card" aria-labelledby={titleId}>
      <h2 id={titleId} className="map-card-title">
        {title}
      </h2>
      {children}
    </section>
  );
}

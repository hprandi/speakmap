import { MapCard } from "../../components/MapCard";

export function UnsupportedBrowserCard() {
  return (
    <MapCard title="This browser can’t transcribe speech">
      <p>Open Speakmap in Chrome, Edge or Safari to map by voice.</p>
    </MapCard>
  );
}

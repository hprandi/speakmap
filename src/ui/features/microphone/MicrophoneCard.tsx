import { useTranslation } from "react-i18next";
import { MapCard } from "../../components/MapCard";
import type { MicrophonePermission } from "./MicrophonePermission";
import "./MicrophoneCard.css";

type MicrophoneCardProps = {
  readonly permission: MicrophonePermission;
  readonly blocked: boolean;
};

export function MicrophoneCard({ permission, blocked }: MicrophoneCardProps) {
  const { t } = useTranslation();

  if (blocked) {
    return (
      <MapCard title={t("microphone.blockedTitle")}>
        <p>{t("microphone.blockedText")}</p>
      </MapCard>
    );
  }

  return (
    <MapCard title={t("microphone.askTitle")}>
      <p>{t("microphone.askText")}</p>
      <button type="button" className="microphone-card-allow" onClick={() => void permission.request()}>
        {t("microphone.allow")}
      </button>
    </MapCard>
  );
}

import { useTranslation } from "react-i18next";
import { MapCard } from "../../components/MapCard";

export function UnsupportedBrowserCard() {
  const { t } = useTranslation();

  return (
    <MapCard title={t("pushToTalk.unsupportedTitle")}>
      <p>{t("pushToTalk.unsupportedText")}</p>
    </MapCard>
  );
}

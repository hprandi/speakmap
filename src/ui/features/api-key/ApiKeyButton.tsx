import { useTranslation } from "react-i18next";
import keyIcon from "../../assets/icons/key.svg";
import { Icon } from "../../components/Icon";
import { maskApiKey } from "./MaskApiKey";
import "./ApiKeyButton.css";

type ApiKeyButtonProps = {
  readonly apiKey: string;
  readonly onClear: () => void;
};

export function ApiKeyButton({ apiKey, onClear }: ApiKeyButtonProps) {
  const { t } = useTranslation();
  const masked = maskApiKey(apiKey);

  return (
    <button type="button" className="api-key-button" aria-label={t("apiKey.clearWithMask", { masked })}
      title={t("apiKey.clear")}
      onClick={onClear}>
      <Icon src={keyIcon} size={14} />
      <span className="api-key-button-mask">{masked}</span>
    </button>
  );
}

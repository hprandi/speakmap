import { useTranslation } from "react-i18next";
import type { Language } from "../../../domain/Language";
import chevronDownIcon from "../../assets/icons/chevron-down.svg";
import { Icon } from "../../components/Icon";
import "./LanguageSelector.css";

const LANGUAGE_NAMES: Record<Language, string> = {
  "en-US": "English",
  "pt-BR": "Português",
};

type LanguageSelectorProps = {
  readonly language: Language;
  readonly onChange: (language: Language) => void;
};

export function LanguageSelector({ language, onChange }: LanguageSelectorProps) {
  const { t } = useTranslation();

  return (
    <span className="language-selector">
      <select
        className="language-selector-select"
        aria-label={t("language.selector")}
        value={language}
        onChange={(event) => onChange(event.target.value as Language)}
      >
        {Object.entries(LANGUAGE_NAMES).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
      <Icon src={chevronDownIcon} size={14} className="language-selector-chevron" />
    </span>
  );
}

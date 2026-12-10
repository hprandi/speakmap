import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { MapCard } from "../../components/MapCard";
import "./ApiKeyCard.css";

type ApiKeyCardProps = {
  readonly onSave: (apiKey: string) => void;
};

export function ApiKeyCard({ onSave }: ApiKeyCardProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const inputId = useId();

  function save(event: FormEvent) {
    event.preventDefault();
    if (draft.trim() === "") return;
    onSave(draft);
    setDraft("");
  }

  return (
    <MapCard title={t("apiKey.cardTitle")}>
      <form className="api-key-card-form" onSubmit={save}>
        <label className="api-key-card-label" htmlFor={inputId}>
          {t("apiKey.fieldLabel")}
        </label>
        <div className="api-key-card-row">
          <input
            id={inputId}
            className="api-key-card-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="sk-ant-..."
          />
          <button type="submit" className="api-key-card-save">
            {t("apiKey.save")}
          </button>
        </div>
        <p className="api-key-card-hint">
          {t("apiKey.hint")}
        </p>
      </form>
    </MapCard>
  );
}

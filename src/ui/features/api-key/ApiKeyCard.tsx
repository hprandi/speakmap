import { useId, useState, type FormEvent } from "react";
import { MapCard } from "../../components/MapCard";
import "./ApiKeyCard.css";

type ApiKeyCardProps = {
  readonly onSave: (apiKey: string) => void;
};

export function ApiKeyCard({ onSave }: ApiKeyCardProps) {
  const [draft, setDraft] = useState("");
  const inputId = useId();

  function save(event: FormEvent) {
    event.preventDefault();
    if (draft.trim() === "") return;
    onSave(draft);
    setDraft("");
  }

  return (
    <MapCard title="Add your Anthropic API key">
      <form className="api-key-card-form" onSubmit={save}>
        <label className="api-key-card-label" htmlFor={inputId}>
          Anthropic API key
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
            Save key
          </button>
        </div>
        <p className="api-key-card-hint">
          Use a dedicated key with a spending limit. It is stored only in this browser and sent only to Anthropic.
        </p>
      </form>
    </MapCard>
  );
}

import { maskApiKey } from "./MaskApiKey";
import "./ApiKeyButton.css";

type ApiKeyButtonProps = {
  readonly apiKey: string;
  readonly onClear: () => void;
};

export function ApiKeyButton({ apiKey, onClear }: ApiKeyButtonProps) {
  const masked = maskApiKey(apiKey);

  return (
    <button type="button" className="api-key-button" aria-label={`Clear API key (${masked})`} title="Clear API key" onClick={onClear}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="8" cy="15" r="4" />
        <path d="M11 12 L20 3 M17 6 L20 9" />
      </svg>
      <span className="api-key-button-mask">{masked}</span>
    </button>
  );
}

import { useId } from "react";
import "./Brand.css";

export function Brand() {
  const gradientId = useId();

  return (
    <div className="brand">
      <svg className="brand-symbol" width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="5" y1="16" x2="27" y2="16">
            <stop offset="0" stopColor="#8B5CFF" />
            <stop offset="1" stopColor="#22D3A6" />
          </linearGradient>
        </defs>
        <path
          d="M5 16 Q8 11.5 11 16 Q13.5 19.5 16 16 C18.5 12.5 21.5 9.5 27 10 M16 16 C18.5 19.5 21.5 22.5 27 22"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <h1 className="brand-name">Speakmap</h1>
    </div>
  );
}

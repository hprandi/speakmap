import symbol from "../../assets/logo/speakmap-symbol.svg";
import "./Brand.css";

export function Brand() {
  return (
    <div className="brand">
      <img className="brand-symbol" src={symbol} width="26" height="26" alt="" />
      <h1 className="brand-name">Speakmap</h1>
    </div>
  );
}

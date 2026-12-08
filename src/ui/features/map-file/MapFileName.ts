export function defaultMapFileName(date: Date): string {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes()];
  return `speakmap-${parts.map(twoDigits).join("-")}.json`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

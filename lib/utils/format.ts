/**
 * Formatting helpers for The Tape.
 *
 * All numbers in an issue must be typographically consistent:
 *   - Tabular numerals (handled by CSS font-variant-numeric)
 *   - Locked decimal places per asset class
 *   - Em-dash minus, not hyphen-minus
 *   - Three-digit grouping for >= 10,000
 */

const FANCY_MINUS = "\u2212"; // − (Unicode minus)

export function num(value: number | null | undefined, decimals = 2): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const fixed = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `${FANCY_MINUS}${fixed}` : fixed;
}

export function pct(value: number | null | undefined, decimals = 2): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const fixed = Math.abs(value).toFixed(decimals);
  if (value > 0) return `+${fixed}`;
  if (value < 0) return `${FANCY_MINUS}${fixed}`;
  return "flat";
}

export function bp(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value === 0) return "flat";
  const rounded = Math.round(value);
  return rounded > 0 ? `+${rounded}` : `${FANCY_MINUS}${Math.abs(rounded)}`;
}

export function price(value: number | null | undefined, decimals = 2): string {
  return num(value, decimals);
}

export function dollarVolume(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(0)}k`;
  return value.toFixed(0);
}

export function direction(value: number | null | undefined): "up" | "dn" | "flat" {
  if (value == null || value === 0) return "flat";
  return value > 0 ? "up" : "dn";
}

/** Format a date as 'Friday, May 15, 2026' (for the dateline). */
export function dateline(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date + "T12:00:00Z") : date;
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Format a date as '2026-05-15' for URLs. */
export function dateSlug(date: Date | string): string {
  if (typeof date === "string") return date.split("T")[0];
  return date.toISOString().split("T")[0];
}

/** Issue number — days since launch. */
export function issueNumber(date: Date | string, launchDate = "2026-05-18"): number {
  const d = typeof date === "string" ? new Date(date + "T12:00:00Z") : date;
  const launch = new Date(launchDate + "T12:00:00Z");
  const days = Math.floor((d.getTime() - launch.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, days + 1);
}

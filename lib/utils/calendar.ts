import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { subDays } from "date-fns";

/**
 * NYSE trading calendar helpers.
 *
 * Our cron fires at 4:30am ET. At that moment, "today's issue"
 * covers the *prior* trading session's close. This file owns
 * the question of which date that is.
 *
 * Holidays are hard-coded for 2026-2027 and should be refreshed
 * annually. The NYSE publishes the calendar each fall.
 */

const NYSE_HOLIDAYS_2026 = new Set([
  "2026-01-01", // New Year's Day
  "2026-01-19", // MLK Day
  "2026-02-16", // Presidents Day
  "2026-04-03", // Good Friday
  "2026-05-25", // Memorial Day
  "2026-06-19", // Juneteenth
  "2026-07-03", // Independence Day (observed)
  "2026-09-07", // Labor Day
  "2026-11-26", // Thanksgiving
  "2026-12-25", // Christmas
]);

const NYSE_HOLIDAYS_2027 = new Set([
  "2027-01-01",
  "2027-01-18",
  "2027-02-15",
  "2027-03-26",
  "2027-05-31",
  "2027-06-18",
  "2027-07-05",
  "2027-09-06",
  "2027-11-25",
  "2027-12-24",
]);

const ET = "America/New_York";

function ymd(d: Date): string {
  return formatInTimeZone(d, ET, "yyyy-MM-dd");
}

function isWeekend(d: Date): boolean {
  const dow = Number(formatInTimeZone(d, ET, "i")); // 1=Mon..7=Sun
  return dow >= 6;
}

function isHoliday(d: Date): boolean {
  const s = ymd(d);
  return NYSE_HOLIDAYS_2026.has(s) || NYSE_HOLIDAYS_2027.has(s);
}

export function isTradingDay(d: Date): boolean {
  return !isWeekend(d) && !isHoliday(d);
}

/**
 * Returns the most recent completed trading session in ET as YYYY-MM-DD.
 * Called from the cron at 4:30am ET — by then yesterday's close is final.
 */
export function priorTradingDay(now: Date = new Date()): string {
  let d = subDays(toZonedTime(now, ET), 1);
  while (!isTradingDay(d)) {
    d = subDays(d, 1);
  }
  return ymd(d);
}

/** "Next trading day after this one." For the calendar section. */
export function nextTradingDay(from: string): string {
  let d = new Date(from + "T12:00:00Z");
  do {
    d = new Date(d.getTime() + 24 * 60 * 60 * 1000);
  } while (!isTradingDay(d));
  return ymd(d);
}

/** Iterate trading days [from, to] inclusive. */
export function tradingDaysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let d = new Date(from + "T12:00:00Z");
  const end = new Date(to + "T12:00:00Z");
  while (d <= end) {
    if (isTradingDay(d)) out.push(ymd(d));
    d = new Date(d.getTime() + 24 * 60 * 60 * 1000);
  }
  return out;
}

/** Date helpers. All work in local time, so time zones can't shift a date. */

const MONTH_DAY_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Inclusive "yyyy-MM-dd" range as text, e.g. "Dec 20 to Dec 24, 5 days". */
export const formatPeriod = (start, end) => {
  // Without a time, the string would be parsed as UTC
  const from = new Date(`${start}T00:00`);
  const to = new Date(`${end}T00:00`);
  // Rounded because a daylight saving change makes a day 23 or 25 hours
  const days = Math.round((to - from) / MS_PER_DAY) + 1;
  return `${MONTH_DAY_FORMAT.format(from)} to ${MONTH_DAY_FORMAT.format(to)}, ${days} ${days === 1 ? "day" : "days"}`;
};

export const formatYMD = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const addDays = (date, n) => {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
};

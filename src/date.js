/** Date helpers. All work in local time, so time zones can't shift a date. */

/** Date -> "yyyy-MM-dd" */
export const toISODate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/** "yyyy-MM-dd" -> Date at local midnight */
export const parseISODate = (str) => {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** A new Date `n` days after `date` */
export const addDays = (date, n) => {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
};

import { getPeriodLength, recordPeriod } from "./api.js";
import { addDays, formatYMD } from "./date.js";
import "./period-calendar.js";

const DEFAULT_PERIOD_LENGTH = 7;

const calendar = document.querySelector("period-calendar");
const form = document.querySelector("form");
const fieldset = form.querySelector("fieldset");
const submit = form.querySelector("button[type=submit]");

/** Submit only with a full range. */
const toggleSubmit = (start, end) => {
  submit.disabled = !start || !end;
};

/** Set the default range from the period length, then unlock the fieldset and calendar. */
const initialize = async () => {
  const periodLength = await getPeriodLength().catch(
    () => DEFAULT_PERIOD_LENGTH,
  );
  const today = new Date();
  const startValue = formatYMD(today);
  // The range is inclusive: a period of N days ends N - 1 days after it starts
  const endValue = formatYMD(addDays(today, periodLength - 1));
  calendar.setRange(startValue, endValue);
  toggleSubmit(startValue, endValue);
  calendar.removeAttribute("data-loading");
  fieldset.disabled = false;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  fieldset.disabled = true;
  try {
    await recordPeriod(calendar.start, calendar.end);
  } catch (err) {
    alert(`Failed to save: ${err.message || err}`);
  } finally {
    fieldset.disabled = false;
  }
};

calendar.addEventListener("change", (e) =>
  toggleSubmit(e.detail.start, e.detail.end),
);
form.addEventListener("submit", handleSubmit);
initialize();

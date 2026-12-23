import { getPeriodLength, recordPeriod } from "./api.js";
import { addDays, formatYMD } from "./date.js";
import "./moon-phase.css";
import "./period-calendar.js";

const DEFAULT_PERIOD_LENGTH = 7;

const calendar = document.querySelector("period-calendar");
const start = document.getElementById("start");
const end = document.getElementById("end");
const form = document.querySelector("form");
const fieldset = form.querySelector("fieldset");
const submit = form.querySelector("button[type=submit]");

/** Copy the calendar's range into the hidden inputs; submit only with a full range. */
const syncRange = (startValue, endValue) => {
  start.value = startValue ?? "";
  end.value = endValue ?? "";
  submit.disabled = !startValue || !endValue;
};

/* The fieldset and calendar become available after the period length has loaded */
const initialize = async () => {
  const periodLength = await getPeriodLength().catch(
    () => DEFAULT_PERIOD_LENGTH,
  );
  const today = new Date();
  const startValue = formatYMD(today);
  // The range is inclusive: a period of N days ends N - 1 days after it starts
  const endValue = formatYMD(addDays(today, periodLength - 1));
  calendar.setRange(startValue, endValue);
  syncRange(startValue, endValue);
  calendar.removeAttribute("data-loading");
  fieldset.disabled = false;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  fieldset.disabled = true;
  try {
    await recordPeriod(start.value, end.value);
  } catch (err) {
    alert(`Failed to save: ${err.message || err}`);
  } finally {
    fieldset.disabled = false;
  }
};

calendar.addEventListener("change", (e) =>
  syncRange(e.detail.start, e.detail.end),
);
form.addEventListener("submit", handleSubmit);
initialize();

import { addDays, formatYMD } from "./date.js";
import { devDelay } from "./dev.js";
import "./moon-phase.css";
import "./period-calendar.js";

const calendar = document.querySelector("period-calendar");
const start = document.getElementById("start");
const end = document.getElementById("end");
const form = document.querySelector("form");
const fieldset = form.querySelector("fieldset");
const submit = form.querySelector("button[type=submit]");

const DEFAULT_PERIOD_LENGTH = 7;

/**
 * PERIOD_LENGTH from the data sheet via Apps Script.
 * Falls back to the default in local dev (no `google` global) or on any failure.
 */
const fetchPeriodLength = async () => {
  if (typeof google === "undefined") {
    await devDelay();
    return DEFAULT_PERIOD_LENGTH;
  }
  return new Promise((resolve) => {
    google.script.run
      .withSuccessHandler((v) => resolve(Number(v)))
      .withFailureHandler(() => resolve(DEFAULT_PERIOD_LENGTH))
      .getPeriodLength();
  });
};

/** Copy the calendar's range into the hidden inputs; submit only with a full range. */
const syncRange = (startValue, endValue) => {
  start.value = startValue ?? "";
  end.value = endValue ?? "";
  submit.disabled = !startValue || !endValue;
};

calendar.addEventListener("change", (e) =>
  syncRange(e.detail.start, e.detail.end),
);

/* The fieldset and calendar become available after the period length has loaded */
fetchPeriodLength().then((periodLength) => {
  const today = new Date();
  const startValue = formatYMD(today);
  // The range is inclusive: a period of N days ends N - 1 days after it starts
  const endValue = formatYMD(addDays(today, periodLength - 1));
  calendar.setRange(startValue, endValue);
  syncRange(startValue, endValue);
  // Loading is done: enable the form and calendar
  calendar.removeAttribute("data-loading");
  fieldset.disabled = false;
});

/** Record the period via Apps Script: write it to the period sheet, then sync the calendar. */
const submitPeriod = async (startValue, endValue) => {
  if (typeof google === "undefined") {
    console.log("recordPeriod (local dev)", startValue, endValue);
    await devDelay();
    return null;
  }
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      .recordPeriod(startValue, endValue);
  });
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  fieldset.disabled = true;
  try {
    await submitPeriod(start.value, end.value);
  } catch (err) {
    alert(`Failed to save: ${err.message || err}`);
  } finally {
    fieldset.disabled = false;
  }
});

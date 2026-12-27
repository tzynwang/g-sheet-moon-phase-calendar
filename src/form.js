import { getPeriodLength, recordPeriod } from "./api.js";
import { addDays, formatPeriod, formatYMD } from "./date.js";
import "./period-calendar.js";

const DEFAULT_PERIOD_LENGTH = 7;

const calendar = document.querySelector("period-calendar");
const form = document.querySelector("form");
const fieldset = form.querySelector("fieldset");
const submit = form.querySelector("button[type=submit]");
const notification = document.querySelector(".notification");
const notificationPeriod = notification.querySelector(".notification-period");
const notificationClose = notification.querySelector(".notification-close");

/** The picked range as {start, end}; either is missing while unset. */
const readRange = () => Object.fromEntries(new FormData(form));

/** Submit only with a full range. */
const toggleSubmit = () => {
  const { start, end } = readRange();
  submit.disabled = !start || !end;
};

/** Set the default range from the period length, then unlock the fieldset and calendar. */
const initialize = async () => {
  // FIXME: the error is dropped, so a bad PERIOD_LENGTH looks like a real 7-day length
  const periodLength = await getPeriodLength().catch(
    () => DEFAULT_PERIOD_LENGTH,
  );
  const today = new Date();
  // The range is inclusive: a period of N days ends N - 1 days after it starts
  calendar.setRange(
    formatYMD(today),
    formatYMD(addDays(today, periodLength - 1)),
  );
  calendar.removeAttribute("data-loading");
  fieldset.disabled = false;
  // After the unlock: a disabled calendar is left out of the form data
  toggleSubmit();
};

const showNotification = (start, end) => {
  notificationPeriod.textContent = formatPeriod(start, end);
  notification.hidden = false;
};

const hideNotification = () => {
  notification.hidden = true;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  const { start, end } = readRange();
  fieldset.disabled = true;
  hideNotification();
  try {
    await recordPeriod(start, end);
    showNotification(start, end);
  } catch (err) {
    alert(`Failed to save: ${err.message || err}`);
  } finally {
    fieldset.disabled = false;
  }
};

form.addEventListener("change", toggleSubmit);
form.addEventListener("submit", handleSubmit);
calendar.addEventListener("change", hideNotification);
notificationClose.addEventListener("click", hideNotification);
initialize();

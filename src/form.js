import { getPeriodLength, recordPeriod } from "./api.js";
import { addDays, formatPeriod, formatYMD } from "./date.js";
import {
  hideNotification,
  hideUnlessError,
  reportProblem,
  showNotification,
} from "./notification.js";
import "./period-calendar.js";

const DEFAULT_PERIOD_LENGTH = 7;

const calendar = document.querySelector("period-calendar");
const form = document.querySelector("form");
const fieldset = form.querySelector("fieldset");
const submit = form.querySelector("button[type=submit]");

/** The picked range as {start, end}; either is missing while unset. */
const readRange = () => Object.fromEntries(new FormData(form));

/** Submit only with a full range. */
const toggleSubmit = () => {
  const { start, end } = readRange();
  submit.disabled = !start || !end;
};

/** Set the default range from the period length, then unlock the fieldset and calendar. */
const initialize = async () => {
  const periodLength = await getPeriodLength().catch((err) => {
    reportProblem(
      {
        status: "warning",
        title: "Using default length",
        action: `${DEFAULT_PERIOD_LENGTH} days are selected.`,
      },
      err,
    );
    return DEFAULT_PERIOD_LENGTH;
  });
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

const handleSubmit = async (e) => {
  e.preventDefault();
  const { start, end } = readRange();
  fieldset.disabled = true;
  hideNotification();

  let result;
  try {
    result = await recordPeriod(start, end);
  } catch (err) {
    // The period may be saved with only the reply lost, so don't call it a failed save
    reportProblem(
      {
        status: "error",
        title: "Save not confirmed",
        action: "Check the sheet before trying again.",
      },
      err,
    );
    return;
  } finally {
    fieldset.disabled = false;
  }

  if (result.syncError) {
    reportProblem(
      {
        status: "warning",
        title: "Saved, but calendar is out of date",
        action: "Don't save it again.",
      },
      new Error(result.syncError),
    );
    return;
  }
  showNotification({
    status: "success",
    title: "Period saved",
    body: formatPeriod(start, end),
  });
};

form.addEventListener("change", toggleSubmit);
form.addEventListener("submit", handleSubmit);
calendar.addEventListener("change", hideUnlessError);
initialize();

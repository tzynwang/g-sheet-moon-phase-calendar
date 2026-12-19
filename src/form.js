const start = document.getElementById("start");
const end = document.getElementById("end");
const form = document.querySelector("form");
const submit = form.querySelector("button");

const DEFAULT_PERIOD_LENGTH = 7;

const toDateInputValue = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/**
 * PERIOD_LENGTH from the data sheet via Apps Script.
 * Falls back to the default in local dev (no `google` global) or on any failure.
 */
const fetchPeriodLength = () =>
  new Promise((resolve) => {
    if (typeof google === "undefined") return resolve(DEFAULT_PERIOD_LENGTH);
    google.script.run
      .withSuccessHandler((v) => resolve(Number(v)))
      .withFailureHandler(() => resolve(DEFAULT_PERIOD_LENGTH))
      .getPeriodLength();
  });

const today = new Date();
start.value = toDateInputValue(today);

const setEnd = (periodLength) => {
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + periodLength);
  end.value = toDateInputValue(endDate);
};

// `end` and submit start disabled (see index.html) until the period length is known
fetchPeriodLength().then((periodLength) => {
  setEnd(periodLength);
  end.disabled = false;
  submit.disabled = false;
});

/** Record the period via Apps Script: write it to the period sheet, then sync the calendar. */
const submitPeriod = (startValue, endValue) =>
  new Promise((resolve, reject) => {
    if (typeof google === "undefined") {
      console.log("recordPeriod (local dev)", startValue, endValue);
      return resolve(null);
    }
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      .recordPeriod(startValue, endValue);
  });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submit.disabled = true;
  try {
    await submitPeriod(start.value, end.value);
  } catch (err) {
    alert(`Failed to save: ${err.message || err}`);
  } finally {
    submit.disabled = false;
  }
});

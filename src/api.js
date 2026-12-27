/** Delay used to simulate Apps Script latency in local dev. */
const DEV_DELAY_MS = 3000;

const devDelay = () =>
  new Promise((resolve) => setTimeout(resolve, DEV_DELAY_MS));

/** Stand-ins for the Apps Script functions when the page runs outside Apps Script. */
const devStubs = {
  getPeriodLength: () => 7,
  recordPeriod: (start, end) => {
    console.log("recordPeriod (local dev)", start, end);
    return { syncError: null };
  },
};

const isLocalDev = typeof google === "undefined";

/** Call an Apps Script server function by name, or its local-dev stub. */
const callServer = async (name, ...args) => {
  if (isLocalDev) {
    await devDelay();
    return devStubs[name](...args);
  }
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      [name](...args);
  });
};

/** PERIOD_LENGTH from the data sheet. */
export const getPeriodLength = async () =>
  Number(await callServer("getPeriodLength"));

/**
 * Write the period to the period sheet, then sync the calendar. Resolves once the period is
 * saved; syncError is the error message if the sync failed, else null.
 */
export const recordPeriod = (start, end) =>
  callServer("recordPeriod", start, end);

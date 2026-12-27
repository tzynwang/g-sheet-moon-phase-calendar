/** Longest wait for a server reply, so a lost one can't lock the form forever. */
const CALL_TIMEOUT_MS = 30_000;

/** Delay used to simulate Apps Script latency in local dev. */
const DEV_DELAY_MS = 3_000;

const devDelay = () =>
  new Promise((resolve) => setTimeout(resolve, DEV_DELAY_MS));

/** Failure to simulate: `?stub=length-error`, `save-error` or `sync-error` in the URL. */
const stubFailure = new URLSearchParams(location.search).get("stub");

/** Stand-ins for the Apps Script functions used in local dev. */
const devStubs = {
  getPeriodLength: () => {
    if (stubFailure === "length-error") {
      throw new Error("Simulated length error.");
    }
    return 7;
  },
  recordPeriod: (start, end) => {
    console.log("recordPeriod (local dev)", start, end);
    if (stubFailure === "save-error") {
      throw new Error("Simulated save error.");
    }
    return {
      syncError: stubFailure === "sync-error" ? "Simulated sync error." : null,
    };
  },
};

/** `npm run dev`, from any device, or `npm run preview`, which serves the built page. */
const isLocalDev = import.meta.env.DEV || location.hostname === "localhost";

const callStub = async (name, args) => {
  await devDelay();
  return devStubs[name](...args);
};

const callAppsScript = (name, args) =>
  new Promise((resolve, reject) => {
    if (typeof google === "undefined") {
      throw new Error(
        `Can't call ${name}: the page must be opened from its Apps Script URL.`,
      );
    }
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      [name](...args);
  });

/** Reject after the time limit. The server isn't stopped, so the call may still take effect. */
const rejectAfterTimeout = (name) =>
  new Promise((_, reject) => {
    setTimeout(
      () =>
        reject(
          new Error(`${name} didn't reply within ${CALL_TIMEOUT_MS / 1000} s.`),
        ),
      CALL_TIMEOUT_MS,
    );
  });

/** Call an Apps Script server function by name, or its local-dev stub. */
const callServer = (name, ...args) =>
  Promise.race([
    isLocalDev ? callStub(name, args) : callAppsScript(name, args),
    rejectAfterTimeout(name),
  ]);

/** PERIOD_LENGTH from the data sheet. */
export const getPeriodLength = async () =>
  Number(await callServer("getPeriodLength"));

/**
 * Write the period to the period sheet, then sync the calendar. Resolves once the period is
 * saved; syncError is the error message if the sync failed, else null.
 */
export const recordPeriod = (start, end) =>
  callServer("recordPeriod", start, end);

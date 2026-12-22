/** Delay used to simulate Apps Script latency in local dev. */
export const DEV_DELAY_MS = 3000;

/** Resolve after `ms` milliseconds. Use it in local-dev stubs to see loading states. */
export const devDelay = (ms = DEV_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

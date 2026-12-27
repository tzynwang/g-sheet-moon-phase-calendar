/**
 * Serves the period tracker page, records each new period in the sheet, then mirrors the data
 * sheet's HISTORY and PREDICTIONS rows onto Google Calendar.
 *
 * Called by the page:
 *
 * - doGet(): serves the built page.
 * - getPeriodLength(): PERIOD_LENGTH from the data sheet.
 * - recordPeriod(start, end): appends the period, then calls syncPeriodsToCalendar. Returns
 *   {syncError}: the error message if the sync failed, else null.
 *
 * Run from the script editor (bottom of the file):
 *
 * - syncPeriodsToCalendar(): mirrors HISTORY and PREDICTIONS onto the calendar.
 * - deleteAllEvents(): empties the calendar.
 *
 * Sheet layout expected:
 *
 * - period: start | end (date cells, oldest at top, newest at bottom, format as custom date and
 *   time YYYY/MM/DD)
 * - data: key | value (PERIOD_LENGTH, CYCLE_LENGTH, HISTORY, PREDICTIONS)
 *
 *   - HISTORY: the latest period history.
 *   - PREDICTIONS: the PREDICTION_COUNT set of predicted future periods.
 *
 * HISTORY / PREDICTIONS rows hold values like "yyyy-MM-dd~yyyy-MM-dd" from column B onward. Each
 * calendar event is tagged with a private extended property named after its row (HISTORY=true or
 * PREDICTIONS=true), and the calendar is made to mirror each row exactly.
 */

const CONFIG = {
  CALENDAR_ID:
    PropertiesService.getScriptProperties().getProperty("CALENDAR_ID"),
  DATA_SHEET_NAME: "data",
  PERIOD_SHEET_NAME: "period",
  // Column A keys of the data sheet. HISTORY and PREDICTIONS are also the private
  // extended property names on existing calendar events, so their values must not change.
  KEYS: {
    PERIOD_LENGTH: "PERIOD_LENGTH",
    HISTORY: "HISTORY",
    PREDICTIONS: "PREDICTIONS",
  },
  ACTUAL_TITLE: "🩸",
  PREDICTED_TITLE: "😈",
};

/** Serve the Vite-built page (dist/index.html, pushed as the "index" file). */
function doGet() {
  return HtmlService.createHtmlOutputFromFile("index");
}

/** Called from the page with google.script.run: the PERIOD_LENGTH value of the data sheet. */
function getPeriodLength() {
  const sheet = getSheet_(CONFIG.DATA_SHEET_NAME);
  const row = findRow_(sheet, CONFIG.KEYS.PERIOD_LENGTH);
  const periodLength = sheet.getRange(row, 2).getValue();
  // Blank, text, formula error and date cells aren't read as numbers
  if (typeof periodLength !== "number" || !(periodLength > 0))
    throw new Error(
      `Bad ${CONFIG.KEYS.PERIOD_LENGTH} value "${periodLength}", expected a number greater than 0`,
    );
  return periodLength;
}

function recordPeriod(start, end) {
  appendPeriodRow_(start, end);
  // Commit the write so the data sheet's HISTORY / PREDICTIONS formulas recalculate
  // from the new row before the sync reads them
  SpreadsheetApp.flush();
  try {
    syncPeriodsToCalendar();
    return { syncError: null };
  } catch (err) {
    // Returned, not thrown: the row is already written, so the save itself succeeded.
    // Logged here because Apps Script only logs errors that are thrown.
    console.error(err.stack);
    return { syncError: err.message };
  }
}

/**
 * Write a period ("yyyy-MM-dd" strings) to the first empty row after the last filled start/end
 * row of the period sheet, adding a row at the bottom if the sheet has none left.
 */
function appendPeriodRow_(start, end) {
  const sheet = getSheet_(CONFIG.PERIOD_SHEET_NAME);

  // Last row with anything in start or end; preformatted empty rows don't count
  const maxRows = sheet.getMaxRows();
  const periodRows = sheet.getRange(1, 1, maxRows, 2).getValues();
  let lastFilled = 0; // 1-based, 0 = sheet is empty
  periodRows.forEach(([startCell, endCell], i) => {
    if (startCell !== "" || endCell !== "") lastFilled = i + 1;
  });

  const row = lastFilled + 1;
  if (row > maxRows) sheet.insertRowAfter(maxRows);
  sheet.getRange(row, 1, 1, 2).setValues([[start, end]]);
}

/**
 * Make the events tagged `tag` match the ranges in the data row `tag`: delete events whose dates
 * aren't in the row, create ranges with no event.
 */
function syncRow_(sheet, tag, title) {
  const wantedRanges = readRangeRow_(sheet, tag); // Map key -> {start, endExclusive}
  const existingEvents = listTagged_(tag); // [{id, key}]

  // Keep the first event for each wanted key; later events with the same key are
  // duplicates and go too
  const keptKeys = new Set();
  const toDelete = existingEvents.filter((event) => {
    if (!wantedRanges.has(event.key) || keptKeys.has(event.key)) return true;
    keptKeys.add(event.key);
    return false;
  });
  toDelete.forEach((event) =>
    Calendar.Events.remove(CONFIG.CALENDAR_ID, event.id),
  );

  const toCreate = [...wantedRanges]
    .filter(([key]) => !keptKeys.has(key))
    .map(([, range]) => range);
  toCreate.forEach((range) => {
    Calendar.Events.insert(
      {
        summary: title,
        start: { date: range.start },
        end: { date: range.endExclusive }, // All-day end is exclusive
        extendedProperties: { private: { [tag]: "true" } },
      },
      CONFIG.CALENDAR_ID,
    );
  });

  Logger.log(
    `${tag}: created ${toCreate.length}, deleted ${toDelete.length}, kept ${keptKeys.size}`,
  );
}

/**
 * Identity of an all-day event, shared by the sheet ranges and the calendar events so syncRow_
 * can match them.
 */
function eventKey_(start, endExclusive) {
  return `${start}|${endExclusive}`;
}

/** All events on the calendar carrying the private property `tag=true`. */
function listTagged_(tag) {
  // One page is enough, a tag never has more than a few dozen events
  const response = Calendar.Events.list(CONFIG.CALENDAR_ID, {
    privateExtendedProperty: `${tag}=true`,
  });
  // Only all-day events have start.date / end.date; anything else never matches a key
  return (response.items || []).map((event) => ({
    id: event.id,
    key: eventKey_(event.start.date, event.end.date),
  }));
}

/**
 * Find the row whose column A is `key` and parse its "yyyy-MM-dd~yyyy-MM-dd" values (column B
 * onward, blanks skipped) into Map key -> {start, endExclusive} as yyyy-MM-dd; throws if the row
 * has no values.
 */
function readRangeRow_(sheet, key) {
  const row = findRow_(sheet, key);

  const [, ...cellValues] = sheet
    .getRange(row, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0];

  const ranges = new Map();
  cellValues
    .map((value) => String(value).trim())
    .filter((value) => value !== "")
    .forEach((value) => {
      const dates = value.split("~");
      if (dates.length !== 2)
        throw new Error(
          `Bad ${key} value "${value}", expected yyyy-MM-dd~yyyy-MM-dd`,
        );
      const [start, endInclusive] = dates;
      const endExclusive = nextDay_(endInclusive);
      ranges.set(eventKey_(start, endExclusive), { start, endExclusive });
    });
  // A blank row means a broken formula; syncing it would delete every event with this tag
  if (ranges.size === 0) throw new Error(`No values in the ${key} row`);
  return ranges;
}

/** "yyyy-MM-dd" -> the following day, computed in UTC so time zones can't shift it. */
function nextDay_(iso) {
  const date = new Date(iso + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/**
 * Sheet row number (1-based, as getRange expects) whose column A is `key`; throws if there is
 * none.
 */
function findRow_(sheet, key) {
  const keys = sheet
    .getRange(1, 1, sheet.getLastRow(), 1)
    .getValues()
    .map(([columnA]) => String(columnA).trim());
  const rowIndex = keys.indexOf(key);
  if (rowIndex === -1)
    throw new Error(`"${key}" not found in column A of "${sheet.getName()}"`);
  return rowIndex + 1;
}

/** The sheet named `name` in the bound spreadsheet; throws if there is none. */
function getSheet_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error(`Sheet "${name}" not found`);
  return sheet;
}

// Run from the script editor. These names have no trailing _ so they stay in the Run menu.

function syncPeriodsToCalendar() {
  const calendar = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
  if (!calendar)
    throw new Error("Calendar not found or no access: " + CONFIG.CALENDAR_ID);

  const sheet = getSheet_(CONFIG.DATA_SHEET_NAME);
  syncRow_(sheet, CONFIG.KEYS.HISTORY, CONFIG.ACTUAL_TITLE);
  syncRow_(sheet, CONFIG.KEYS.PREDICTIONS, CONFIG.PREDICTED_TITLE);
}

function deleteAllEvents() {
  // One page is enough, the calendar never has more than 250 events
  const response = Calendar.Events.list(CONFIG.CALENDAR_ID);
  const events = response.items || [];
  events.forEach((event) =>
    Calendar.Events.remove(CONFIG.CALENDAR_ID, event.id),
  );
  Logger.log(`Deleted ${events.length} events from ${CONFIG.CALENDAR_ID}`);
}

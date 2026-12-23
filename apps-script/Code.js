/**
 * Sync the "period" information into Google Calendar.
 *
 * Sheet layout expected:
 *   period: start | end     (date cells, oldest at top, newest at bottom, format as custom date and time YYYY/MM/DD)
 *   data:   key   | value   (PERIOD_LENGTH, CYCLE_LENGTH, HISTORY, PREDICTIONS)
 *
 *   - HISTORY: the latest period history
 *   - PREDICTIONS: the PREDICTION_COUNT set of predicted future periods
 *
 * HISTORY / PREDICTIONS rows hold values like "yyyy-MM-dd~yyyy-MM-dd" from column B onward.
 * Each calendar event is tagged with a private extended property named after its row
 * (HISTORY=true or PREDICTIONS=true), and the calendar is made to mirror each row exactly.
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
  return Number(sheet.getRange(row, 2).getValue());
}

function recordPeriod(start, end) {
  appendPeriodRow_(start, end);
  // Commit the write so the data sheet's HISTORY / PREDICTIONS formulas recalculate
  // from the new row before the sync reads them
  SpreadsheetApp.flush();
  try {
    syncPeriodsToCalendar();
  } catch (err) {
    // The row is already written, so tell the user not to submit again and create a duplicate
    throw new Error(
      `Saved to sheet, but calendar sync failed: ${err.message || err}`,
    );
  }
}

/**
 * Write a period ("yyyy-MM-dd" strings) to the first empty row after the last filled start/end row of the period sheet,
 * adding a row at the bottom if the sheet has none left.
 */
function appendPeriodRow_(start, end) {
  const sheet = getSheet_(CONFIG.PERIOD_SHEET_NAME);

  // Last row with anything in start or end; preformatted empty rows don't count
  const maxRows = sheet.getMaxRows();
  const cells = sheet.getRange(1, 1, maxRows, 2).getValues();
  let lastFilled = 0; // 1-based, 0 = sheet is empty
  cells.forEach((r, i) => {
    if (r[0] !== "" || r[1] !== "") lastFilled = i + 1;
  });

  const row = lastFilled + 1;
  if (row > maxRows) sheet.insertRowAfter(maxRows);
  sheet.getRange(row, 1, 1, 2).setValues([[start, end]]);
}

/**
 * Make the events tagged `tag` match the ranges in the data row `tag`:
 * delete events whose dates aren't in the row, create ranges with no event.
 */
function syncRow_(sheet, tag, title) {
  const wanted = readRangeRow_(sheet, tag); // Map key -> {start, endExclusive}
  const existing = listTagged_(tag); // [{id, key}]

  let deleted = 0;
  existing.forEach((ev) => {
    if (wanted.has(ev.key)) {
      wanted.delete(ev.key); // already on the calendar, keep it
    } else {
      Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id);
      deleted++;
    }
  });

  wanted.forEach((range) => {
    Calendar.Events.insert(
      {
        summary: title,
        start: { date: range.start },
        end: { date: range.endExclusive }, // all-day end is exclusive
        extendedProperties: { private: { [tag]: "true" } },
      },
      CONFIG.CALENDAR_ID,
    );
  });

  Logger.log(
    `${tag}: created ${wanted.size}, deleted ${deleted}, kept ${existing.length - deleted}`,
  );
}

/** Identity of an all-day event, shared by the sheet ranges and the calendar events so syncRow_ can match them. */
function eventKey_(start, endExclusive) {
  return `${start}|${endExclusive}`;
}

/** All events on the calendar carrying the private property `tag=true`. */
function listTagged_(tag) {
  // One page is enough, a tag never has more than a few dozen events
  const res = Calendar.Events.list(CONFIG.CALENDAR_ID, {
    privateExtendedProperty: `${tag}=true`,
  });
  // Only all-day events have start.date / end.date; anything else never matches a key
  return (res.items || []).map((ev) => ({
    id: ev.id,
    key: eventKey_(ev.start.date, ev.end.date),
  }));
}

/**
 * Find the row whose column A is `key` and parse its "yyyy-MM-dd~yyyy-MM-dd" values
 * (column B onward, blanks skipped) into Map key -> {start, endExclusive} as yyyy-MM-dd.
 */
function readRangeRow_(sheet, key) {
  const row = findRow_(sheet, key);

  const lastCol = sheet.getLastColumn();
  if (lastCol < 2) return new Map();
  const values = sheet.getRange(row, 2, 1, lastCol - 1).getDisplayValues()[0];

  const ranges = new Map();
  values
    .map((v) => String(v).trim())
    .filter((v) => v !== "")
    .forEach((v) => {
      const parts = v.split("~");
      if (parts.length !== 2)
        throw new Error(
          `Bad ${key} value "${v}", expected yyyy-MM-dd~yyyy-MM-dd`,
        );
      const start = parts[0];
      const endExclusive = nextDay_(parts[1]);
      ranges.set(eventKey_(start, endExclusive), { start, endExclusive });
    });
  return ranges;
}

/** "yyyy-MM-dd" -> the following day, computed in UTC so time zones can't shift it */
function nextDay_(iso) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Sheet row number (1-based, as getRange expects) whose column A is `key`; throws if there is none. */
function findRow_(sheet, key) {
  const keys = sheet
    .getRange(1, 1, sheet.getLastRow(), 1)
    .getValues()
    .map((r) => String(r[0]).trim());
  const rowIndex = keys.indexOf(key);
  if (rowIndex === -1)
    throw new Error(
      `"${key}" not found in column A of "${CONFIG.DATA_SHEET_NAME}"`,
    );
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
  const cal = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
  if (!cal)
    throw new Error("Calendar not found or no access: " + CONFIG.CALENDAR_ID);

  const sheet = getSheet_(CONFIG.DATA_SHEET_NAME);
  syncRow_(sheet, CONFIG.KEYS.HISTORY, CONFIG.ACTUAL_TITLE);
  syncRow_(sheet, CONFIG.KEYS.PREDICTIONS, CONFIG.PREDICTED_TITLE);
}

function deleteAllEvents() {
  // One page is enough, the calendar never has more than 250 events
  const res = Calendar.Events.list(CONFIG.CALENDAR_ID);
  const items = res.items || [];
  items.forEach((ev) => Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id));
  Logger.log(`Deleted ${items.length} events from ${CONFIG.CALENDAR_ID}`);
}

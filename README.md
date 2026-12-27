# Moon Phase Calendar

A one-page period tracker that uses Google Sheets for storage and Google Calendar for display.

## Overview

**Why:** A spreadsheet is a good place to keep period history and calculate predictions, but it is awkward to update from a phone, and its dates don't show up next to the rest of your schedule.

**What:** Pick a date range and press **Save period**. The app then:

1. Appends the period to a Google Sheet, whose formulas recalculate the predictions.
2. Mirrors recent periods and predicted ones onto a Google Calendar as all-day events.

The app is built for a single user. It runs as a Google Apps Script web app under the owner's account, and only the owner can open it. There is no separate server or database.

**Stack:** vanilla JavaScript and CSS, Vite, Google Apps Script, and [clasp](https://github.com/google/clasp) for uploading code to Apps Script.

## Getting Started

### Run locally

You need Node.js LTS (see [.nvmrc](.nvmrc)). No Google account or credentials are required.

```sh
nvm use       # optional, if you use nvm
npm install
npm run dev
```

Under `npm run dev`, or on `localhost` as with `npm run preview`, [src/api.js](src/api.js) replaces the server with stubs. Anywhere else, a page opened outside Apps Script shows errors instead of pretending to save.

- Each call takes 3 seconds, to simulate Apps Script latency.
- Saving only logs to the browser console. The real sheet and calendar are never touched.
- The stubs succeed by default. To see error handling, add `?stub=` to the URL:

| URL                   | When    | Notification                       |
| --------------------- | ------- | ---------------------------------- |
| `/?stub=length-error` | On load | Using default length               |
| `/?stub=sync-error`   | On save | Saved, but calendar is out of date |
| `/?stub=save-error`   | On save | Save not confirmed                 |

To check only how the notification looks, call it from the browser console under `npm run dev`:

```js
const { showNotification } = await import("/src/notification.js");
showNotification({ status: "error", title: "Title", body: "Message" }); // or "success", "warning"
```

| Command           | Purpose                                                      |
| ----------------- | ------------------------------------------------------------ |
| `npm run dev`     | Start the dev server, also reachable from your local network |
| `npm run build`   | Build the complete Apps Script project into `dist/`          |
| `npm run preview` | Serve the built page locally, still using the stubs          |
| `npm run format`  | Fix ESLint, Stylelint and Prettier issues across the project |

### Build

`npm run build` turns the repo into an Apps Script project:

```
index.html + src/*  ── bundled and inlined ──▶  dist/index.html
apps-script/*       ── copied unchanged ─────▶  dist/Code.js, dist/appsscript.json
```

The page is inlined into a single HTML file so that Apps Script can serve it with `HtmlService`.

### Deploy

[GitHub Actions](.github/workflows/deploy.yml) builds the project and uploads `dist/` with `clasp push --force`. What happens next depends on how it started:

| Trigger                             | Result                                                            |
| ----------------------------------- | ----------------------------------------------------------------- |
| Push to `master`                    | Updates the test deployment (`/dev` URL). Production is unchanged |
| **Run workflow** in the Actions tab | Also releases a new version to production (`/exec` URL)           |

To release:

1. Run `/write-changelog` in Claude Code, then review the new entry in [CHANGELOG.md](CHANGELOG.md).
2. Commit it and push `master`.
3. On GitHub, open **Actions → Deploy Apps Script** and press **Run workflow**.

[semantic-release](release.config.js) then picks the version from the commits since the last tag, updates `package.json` and pushes the `v-<version>` tag:

| Commits since the last tag        | Version bump           |
| --------------------------------- | ---------------------- |
| Any with `!`, such as `[feat!] …` | Major: `1.2.3 → 2.0.0` |
| Any `[feat]`                      | Minor: `1.2.3 → 1.3.0` |
| Any `[fix]` or `[perf]`           | Patch: `1.2.3 → 1.2.4` |
| Anything else                     | No release             |

> [!WARNING]
> Make changes in this repo, not in the Apps Script editor. Every push overwrites the code and manifest there.

## Data Flow & Architecture

The sheet is the source of truth. The page adds to it, and the calendar is a one-way copy of its results.

```mermaid
flowchart TD
    page["Web page (browser)"] -- "recordPeriod(start, end)" --> server["Server code (Apps Script)"]
    server -- "1. append row" --> period[("Google Sheet tab: period")]
    period -- "2. formulas recalculate" --> data[("Google Sheet tab: data")]
    data -- "3. read HISTORY and PREDICTIONS" --> server
    server -- "4. create and delete events" --> calendar["Google Calendar"]
```

**The prediction logic is not in this repo.** It lives in the sheet's formulas. The code only reads their output.

### What happens at runtime

**On page load**

1. `doGet()` serves the page, with the form disabled and a moon loader showing.
2. The page calls `getPeriodLength()`, which reads `PERIOD_LENGTH` from the sheet. If the call fails, takes over 30 seconds, or the value isn't a positive number, the page uses 7 days and shows a warning.
3. The calendar preselects that many days starting today, and the form unlocks.

**On save**

1. `recordPeriod(start, end)` writes the range to the first empty row after the existing data in the `period` tab.
2. `SpreadsheetApp.flush()` commits the write, so the formulas recalculate before the next read.
3. `syncPeriodsToCalendar()` updates the calendar. If it fails, the period is still saved, so the error is returned as `syncError` instead of thrown.
4. The page shows one of three notifications:
   - **Period saved:** the sheet and calendar are both up to date.
   - **Saved, but calendar is out of date:** the sync failed. Don't save the period again.
   - **Save not confirmed:** the call failed or took over 30 seconds. The period may still have been saved, so check the sheet before trying again.

The rules for handling errors, and every message, are in [.claude/rules/errors.md](.claude/rules/errors.md).

### Design

The app follows IBM's [Carbon Design System](https://carbondesignsystem.com/) for how the UI works, such as token roles, spacing and states. It has its own warmer, softer look, because Carbon's is made for enterprise tools. [.claude/rules/design.md](.claude/rules/design.md) says which side decides what, and how to add a style.

### Where to find things

| File                                                       | Responsibility                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------- |
| [index.html](index.html)                                   | Page markup, including the loader and notification                   |
| [src/form.js](src/form.js)                                 | Page behavior: loading and submitting                                |
| [src/notification.js](src/notification.js)                 | The notification, reporting problems, and catching unexpected errors |
| [src/period-calendar.js](src/period-calendar.js)           | `<period-calendar>`, the date range picker, built as a form control  |
| [src/api.js](src/api.js)                                   | The only link to the server, its time limit, and the local stubs     |
| [src/date.js](src/date.js)                                 | Date helpers, all in local time                                      |
| [src/style.css](src/style.css)                             | Page styles; the calendar and loader have their own files            |
| [apps-script/Code.js](apps-script/Code.js)                 | All server code: serving the page, writing the sheet, syncing        |
| [apps-script/appsscript.json](apps-script/appsscript.json) | Apps Script manifest: time zone, access and Calendar API             |

To add a server call, define a function in `Code.js`, then add its wrapper and stub in `api.js`. Function names ending in `_` are private and can't be called from the page.

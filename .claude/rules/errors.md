---
paths:
  - "src/**"
  - "apps-script/**"
  - "index.html"
---

- Classify errors by effect on data, not origin
- Throw at the source; state problem, location, expected value
- Catch only in page load/save handlers and the calendar sync in `recordPeriod`
- Every catch logs the original error with stack, once
- Show page problems in the notification, never `alert()`
- Only the awaited call goes in `try`

## Messages

Outcome → status: "title" / "message"; `{reason}` = original error message

- Saved and synced → success: "Period saved" / "Dec 20 to Dec 24, 5 days"
- Saved, sync failed → warning: "Saved, but calendar is out of date" / "Don't save it again. {reason}"
- Any save call failure/timeout → error: "Save not confirmed" / "Check the sheet before trying again. {reason}"
- `PERIOD_LENGTH` failed → warning: "Using default length" / "7 days are selected. {reason}"
- Unexpected page error → error: "Something went wrong" / "Reload the page. {reason}"

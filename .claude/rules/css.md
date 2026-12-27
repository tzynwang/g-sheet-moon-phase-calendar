---
paths:
  - "src/**/*.css"
---

- Order rules by markup, outermost first
- State that styles a child: nest in the element with the state, `&[data-loading] .cal-viewport`
- Header comment: what the file styles, where its markup or API lives
- Token comment: why this value; end of line, or line above if Prettier would wrap the value
- Spacing: use only the `--cds-spacing-*` tokens already in `src/style.css`
- Leave `preflight.css` untouched

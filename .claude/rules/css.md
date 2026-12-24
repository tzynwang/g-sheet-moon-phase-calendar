---
paths:
  - "src/**/*.css"
---

# CSS layout (beyond Stylelint)

- One root-level rule per element, plus grouped rules for shared styles
- Order rules by the markup, outermost element first
- State that styles a child: nest in the element with the state, `&[data-loading] .cal-viewport`
- Header comment: what the file styles, where its markup or API lives
- Token comment: why this value; end of line, or the line above if Prettier would wrap the value
- Don't edit `preflight.css` (vendored)

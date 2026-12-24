---
paths:
  - "src/**/*.css"
---

# CSS layout

The rules below cover what Stylelint (`stylelint.config.js`) can't check.

## Rules

- **One per element:** give each element a single root-level rule. Elements may also share a grouped rule for common styles.
- **Order:** start with the outermost element, then follow the order of the markup.
- **State that styles a child:** nest it in the element that has the state, not in the child: `&[data-loading] .cal-viewport`.

## When writing comments

- **Header:** say what the file styles and where its markup or API lives.
- **Tokens:** say why each token has its value. Put the comment at the end of the line, or on the line above when an end-of-line comment would make Prettier wrap the value.

## Leave alone

`preflight.css` is vendored: don't edit it.

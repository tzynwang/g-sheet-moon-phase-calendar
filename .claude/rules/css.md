---
paths:
  - "src/**/*.css"
---

# CSS file layout

Every stylesheet has the same shape, so you know where to look before you open one. Stylelint (`stylelint.config.js`) checks most of it; this file covers what it can't.

## Shape

Header comment, then one root rule `.prefix-root`. Inside it: `--prefix-*` tokens, blank line, own properties, children, host states (`&[data-*]`, `&:has(…)`). `@keyframes` last.

## Rules the linter can't check

- **Children:** nest them in the order they appear in the markup.
- **Header comment:** say what the file styles and where its markup or API lives.
- **Token comments:** say why each token has its value. Put the comment at the end of the line, or on the line above when an end-of-line comment would make Prettier wrap the value.

## Exceptions

- `style.css` holds the shared tokens and bare-element styles, so it has several root rules and no prefix of its own.
- `preflight.css` is vendored: leave it as it is.

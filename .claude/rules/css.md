---
paths:
  - "src/**/*.css"
---

# CSS file layout

Every stylesheet has the same shape, so you know where to look before you open one. Stylelint (`stylelint.config.js`) checks most of it; this file covers what it can't.

## Shape

Header comment, then one root-level rule per element. Inside each rule: `--prefix-*` tokens, blank line, own properties, pseudo-elements (`&::before`), states (`&[data-*]`, `&:hover`, `&:has(…)`). `@keyframes` last.

Nest only pseudo-elements and states. When an element's state styles a child, nest it in the element that has the state: `&[data-loading] .cal-viewport`.

## Rules the linter can't check

- **Rule order:** start with the outermost element, then follow the order of the markup.
- **Header comment:** say what the file styles and where its markup or API lives.
- **Token comments:** say why each token has its value. Put the comment at the end of the line, or on the line above when an end-of-line comment would make Prettier wrap the value.

## Exceptions

- `style.css` holds the shared tokens and bare-element styles, so it has no prefix of its own.
- `preflight.css` is vendored: leave it as it is.

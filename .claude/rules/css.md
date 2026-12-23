---
paths:
  - "src/**/*.css"
---

# CSS file layout

Every stylesheet has the same shape, so you know where to look before opening one.

## Skeleton

```css
/* What this file styles, and where its markup or API lives. */
root-selector {
  --prefix-token: …; /* why this value */

  own box properties

  children, in DOM order
  host states (&[data-*], &:has(…)), last
}

@keyframes …
```

- One root rule per file; nest everything else inside it.
- In every rule, custom properties come first, then a blank line, then ordinary properties.
- Children follow the order they appear in the markup; host states come after all children.
- `@keyframes` go at the end of the file.

## Naming

Give each file its own class and token prefix (`.cal-*` and `--cal-*` in
`period-calendar.css`), so a class in the markup tells you which file styles it.
Shared tokens are `--cds-*` and `--app-*`, defined in `style.css`.

## Comments

- **Header:** what the file styles, and where its markup or API lives.
- **Tokens:** each says why it has its value. Put the comment at the end of the line, or on
  the line above when an end-of-line comment would make Prettier wrap the value.
- **Multi-line:** indent continuation lines to the text, and close with `*/` on the last line:

  ```css
  /* First line of the comment,
     continued here. */
  ```

## Exceptions

- `preflight.css` is vendored: leave it as it is.
- `style.css` styles bare elements and defines the shared tokens, so it has several root rules (in DOM order) and no prefix of its own.

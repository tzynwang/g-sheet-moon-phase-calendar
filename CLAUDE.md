# CLAUDE.md

A personal period tracker. The owner picks a date range, and the app saves it to a Google Sheet. The owner is the only user, so choose simplicity over generality and skip extra accessibility work.

## Conventions

- **Code:** Write for human readers. Keep related code close together, follow SOLID, and name things for what they do or hold.
- **Design:** Follow the IBM Carbon Design System, and check its docs before making design decisions. You may go outside Carbon for a good reason, but point it out and explain why.
- **Comments:** Only add comments where the business logic needs explaining.
- **CSS files:** Lay out every stylesheet in the same way, so you know where to look before opening one. The exception is `preflight.css`, which is vendored and kept as it is.

  ```css
  /* Header: what this file styles, and where its markup or API lives. */
  root-selector {
    --tokens: …; /* each with its reason */

    own box properties

    children, in DOM order
    host states (&[data-*], &:has(…)), last
  }

  @keyframes …; /* end of file */
  ```

  Give each file its own class and token prefix, so a class name in the markup tells you which file styles it. Put custom properties first in every rule. Write multi-line comments as `/* …` with continuation lines indented to the text and `*/` closing the last line.

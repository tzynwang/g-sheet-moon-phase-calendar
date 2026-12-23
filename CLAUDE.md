# CLAUDE.md

A personal period tracker. The owner picks a date range, and the app saves it to a Google Sheet. The owner is the only user, so choose simplicity over generality and skip extra accessibility work.

## Conventions

- **Code:** Write for human readers. Keep related code close together, follow SOLID, and name things for what they do or hold.
- **Comments:** Only add comments where the business logic needs explaining. Format rules are in `.claude/rules/comments.md` and load when you edit code.
- **Design:** Before a visual or UX decision, check the IBM Carbon Design System docs and follow them. You may go outside Carbon for a good reason, but point it out and explain why.
- **CSS files:** Rules for laying out stylesheets are in `.claude/rules/css.md` and load when you edit `src/**/*.css`.

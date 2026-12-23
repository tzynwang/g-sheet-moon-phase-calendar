---
paths:
  - "src/**"
  - "apps-script/**"
  - "index.html"
---

# Comment format

<intro: scope, then run `npm run format` and `npm run lint`; below is what the tools can't check>

## All comments

Backticks for code names that read as words; double quotes for literals and formats.

## JS

- A doc comment above a declaration says what; a `//` comment in a body says why
- Doc comment wording: noun phrase or imperative verb (+ example)
- `//` comments don't end with a full stop
- JSDoc lists: Markdown list after a blank line
- File header: only when the file has a contract (API, sheet layout, data attributes)

## CSS and HTML

No tool formats these, so:

- Capital first letter; full stop on headers and multi-sentence comments only
- Lines within 100 characters
- Continuation indent (+ example)
- CSS file header: always (see `css.md`)

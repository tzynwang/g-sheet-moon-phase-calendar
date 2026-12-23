---
paths:
  - "src/**"
  - "apps-script/**"
  - "index.html"
---

# Comment format

Run npm run format and npm run lint first; they handle mechanical formatting. The rules below cover what those tools can't check.

## All comments

Backticks for code names that read as words; double quotes for literals and formats.

## JS

- A doc comment above a declaration says what; a `//` comment in a body says why
- Doc comment wording: noun phrase or imperative verb (+ example)
- File header: only when the file has a contract (API, sheet layout, data attributes)

## CSS and HTML

Prettier formats the code but not the comments, so:

- Full stop on headers and multi-sentence comments only
- Continuation indent (+ example)
- HTML only (Stylelint checks these in CSS): capital first letter; lines within 100 characters

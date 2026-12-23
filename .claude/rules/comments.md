---
paths:
  - "src/**"
  - "apps-script/**"
  - "index.html"
---

# Comment format

When to comment is in `CLAUDE.md`; this file covers how a comment looks.

## Delimiters

- **JS:** `/** */` directly above a declaration says what it is, returns or does. `//` inside a
  body says why.
- **CSS:** `/* */`. **HTML:** `<!-- -->`.

## Wording

- A doc comment is a noun phrase for something that holds or returns a value, and an imperative
  verb for something that acts:

  ```js
  /** PERIOD_LENGTH from the data sheet. */
  /** Write the period to the period sheet, then sync the calendar. */
  ```

- Start every comment with a capital letter.
- Doc comments, file headers and anything of more than one sentence end with a full stop.
  Short notes (`//` lines, end-of-line comments, one-line CSS notes) don't.
- British spelling in prose (colour, centred); code keeps its own (`color`).
- Put code names in backticks when they could read as plain words (`` `tag` ``, `` `change` ``),
  and literal strings or formats in double quotes ("yyyy-MM-dd"). Names that can't be mistaken
  for words stay bare (data-loading, --cal-\*).

## Layout

- Keep comment lines within 100 characters; Prettier doesn't wrap them.
- In a multi-line comment, indent continuation lines to the text and close on the last line:

  ```js
  /**
   * First line of the comment,
   * continued here.
   */
  ```

  ```css
  /* First line of the comment,
     continued here. */
  ```

## File headers

- CSS: always (see `css.md`).
- JS: only when the file has a contract a reader needs before opening it, such as a public API,
  an expected sheet layout, or a custom element's data attributes.

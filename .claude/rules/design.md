---
paths:
  - "src/**"
  - "index.html"
---

Carbon decides how the UI works; the app decides how it feels: warm, soft, calm, not enterprise.

- Carbon: token names and roles; spacing, type and motion scales; page grid; which states exist; component anatomy, sizes, behavior. Comment what differs and why, beside the code
- App: color values, corners, how states look, moon loader. Differs freely; don't make it more like Carbon

New style:

1. Reuse a token from `src/style.css`, chosen by role, not current color
2. Else find the role, size or behavior in Carbon's docs
3. Add it as `--cds-*` with Carbon's value, or `--app-*` with our own; no new spacing steps
4. Colors need light and dark values, unless one works on both

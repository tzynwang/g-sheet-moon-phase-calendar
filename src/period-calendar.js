import "./period-calendar.css";

import { formatYMD } from "./date.js";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Month header text, e.g. "Dec 2026"; built once since formatters are costly to create */
const MONTH_TITLE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
});

/** Element with optional class and text */
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

/**
 * <period-calendar>: a date range picker showing the current and next month, stacked.
 *
 * No shadow DOM: styled by period-calendar.css through the classes and data-attributes below.
 *   - on the element: data-pending while waiting for the end click
 *   - .cal-viewport:  the scrolling box inside the element, holding the .cal-month sections
 *   - on .cal-day:    data-today, data-start, data-end, data-in-range
 *
 * Each click starts a new pair: the first click sets start, the second sets end
 * (swapped if earlier than start). Fires `change` with detail {start, end}
 * ("yyyy-MM-dd" strings, end null while pending) after every click.
 */
class PeriodCalendar extends HTMLElement {
  start = null;
  end = null;

  connectedCallback() {
    const now = new Date();
    this.today = formatYMD(now);
    this.months = [
      new Date(now.getFullYear(), now.getMonth(), 1),
      new Date(now.getFullYear(), now.getMonth() + 1, 1),
    ];
    // Kept across renders so a click doesn't reset the scroll position
    this.viewport = el("div", "cal-viewport");
    this.replaceChildren(this.viewport);
    this.addEventListener("click", this.#onClick);
    this.#render();
  }

  disconnectedCallback() {
    this.removeEventListener("click", this.#onClick);
  }

  /** Set the range without firing `change`. */
  setRange(start, end) {
    this.start = start;
    this.end = end;
    if (this.isConnected) this.#render();
  }

  #onClick = (e) => {
    const day = e.target.closest(".cal-day");
    if (!day) return;
    const date = day.dataset.date;

    if (this.start === null || this.end !== null) {
      this.start = date;
      this.end = null;
    } else if (date < this.start) {
      // ISO strings compare in date order
      this.end = this.start;
      this.start = date;
    } else {
      this.end = date;
    }

    this.#render();
    this.dispatchEvent(
      new CustomEvent("change", {
        detail: { start: this.start, end: this.end },
        bubbles: true,
      }),
    );
  };

  #render() {
    this.toggleAttribute(
      "data-pending",
      this.start !== null && this.end === null,
    );
    this.viewport.replaceChildren(
      ...this.months.map((m) => this.#renderMonth(m)),
    );
  }

  #renderMonth(first) {
    const year = first.getFullYear();
    const month = first.getMonth();

    const section = el("section", "cal-month");

    // Sticky within its own month: the next month's header pushes it away
    const header = el("header", "cal-header");
    header.append(el("h2", "cal-title", MONTH_TITLE_FORMAT.format(first)));
    const weekdays = el("div", "cal-weekdays");
    weekdays.append(...WEEKDAYS.map((w) => el("span", null, w)));
    header.append(weekdays);
    section.append(header);

    const grid = el("div", "cal-grid");
    const offset = (first.getDay() + 6) % 7; // Monday first
    for (let i = 0; i < offset; i++) grid.append(el("span", "cal-pad"));

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const date = formatYMD(new Date(year, month, d));
      const button = el("button", "cal-day", d);
      button.type = "button";
      button.dataset.date = date;
      button.toggleAttribute("data-today", date === this.today);
      button.toggleAttribute("data-start", date === this.start);
      button.toggleAttribute("data-end", date === this.end);
      button.toggleAttribute(
        "data-in-range",
        this.start !== null &&
          this.end !== null &&
          date >= this.start &&
          date <= this.end,
      );
      grid.append(button);
    }
    section.append(grid);
    return section;
  }
}

customElements.define("period-calendar", PeriodCalendar);

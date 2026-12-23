import { formatYMD } from "./date.js";
import "./period-calendar.css";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Month header text, e.g. "Dec 2026"; built once since formatters are costly to create. */
const MONTH_TITLE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
});

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

/** Next {start, end} after clicking `date`: a new pair starts once the last one is complete. */
const nextRange = ({ start, end }, date) => {
  if (start === null || end !== null) return { start: date, end: null };
  // ISO strings compare in date order
  if (date < start) return { start: date, end: start };
  return { start, end: date };
};

/**
 * <period-calendar>: a date range picker showing the current and next month, stacked.
 *
 * No shadow DOM: styled by period-calendar.css through the classes and data-attributes below.
 *   - on the element: data-pending while waiting for the end click;
 *                     data-loading (set by the page) dims the days under a spinner
 *   - .cal-viewport:  the scrolling box inside the element, holding the .cal-month sections
 *   - on .cal-day:    data-today, data-start, data-end, data-in-range
 *
 * Each click starts a new pair: the first click sets start, the second sets end
 * (swapped if earlier than start). Fires `change` with detail {start, end}
 * ("yyyy-MM-dd" strings, end null while pending) after every click.
 *
 * A form control: inside a <form> it adds "start" and "end" fields to the form data,
 * each left out while unset.
 *
 * The days are built once on connect; later changes only toggle their data-attributes,
 * so scroll position and focus survive a click.
 */
class PeriodCalendar extends HTMLElement {
  static formAssociated = true;

  start = null;
  end = null;
  #days = [];
  #internals = this.attachInternals();

  connectedCallback() {
    this.#build();
    this.addEventListener("click", this.#onClick);
    this.#paint();
  }

  disconnectedCallback() {
    this.removeEventListener("click", this.#onClick);
  }

  /** Set the range without firing `change`. */
  setRange(start, end) {
    this.start = start;
    this.end = end;
    this.#internals.setFormValue(this.#formValue());
    if (this.isConnected) this.#paint();
  }

  /** The range as form fields, leaving out the unset ones. */
  #formValue() {
    const value = new FormData();
    if (this.start) value.append("start", this.start);
    if (this.end) value.append("end", this.end);
    return value;
  }

  #onClick = (e) => {
    const day = e.target.closest(".cal-day");
    if (!day) return;

    const { start, end } = nextRange(this, day.dataset.date);
    this.setRange(start, end);
    this.dispatchEvent(
      new CustomEvent("change", {
        detail: { start: this.start, end: this.end },
        bubbles: true,
      }),
    );
  };

  /** Create the month sections; runs once per connect. */
  #build() {
    const now = new Date();
    const months = [
      new Date(now.getFullYear(), now.getMonth(), 1),
      new Date(now.getFullYear(), now.getMonth() + 1, 1),
    ];

    const viewport = el("div", "cal-viewport");
    viewport.append(...months.map((m) => this.#buildMonth(m)));
    this.replaceChildren(viewport);

    this.#days = [...viewport.querySelectorAll(".cal-day")];
    // Days are in date order and today is in the first month, so day N sits at index N - 1
    this.#days[now.getDate() - 1].toggleAttribute("data-today", true);
  }

  #buildMonth(monthDate) {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const section = el("section", "cal-month");

    // Sticky within its own month: the next month's header pushes it away
    const header = el("header", "cal-header");
    header.append(el("h2", "cal-title", MONTH_TITLE_FORMAT.format(monthDate)));
    const weekdays = el("div", "cal-weekdays");
    weekdays.append(...WEEKDAYS.map((w) => el("span", null, w)));
    header.append(weekdays);
    section.append(header);

    const grid = el("div", "cal-grid");
    const offset = (monthDate.getDay() + 6) % 7; // Monday first
    for (let i = 0; i < offset; i++) grid.append(el("span", "cal-pad"));

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const button = el("button", "cal-day", d);
      button.type = "button";
      button.dataset.date = formatYMD(new Date(year, month, d));
      grid.append(button);
    }
    section.append(grid);
    return section;
  }

  /** Reflect start/end onto the existing days. */
  #paint() {
    const { start, end } = this;
    const hasRange = start !== null && end !== null;
    this.toggleAttribute("data-pending", start !== null && end === null);
    for (const day of this.#days) {
      const date = day.dataset.date;
      day.toggleAttribute("data-start", date === start);
      day.toggleAttribute("data-end", date === end);
      day.toggleAttribute(
        "data-in-range",
        hasRange && date >= start && date <= end,
      );
    }
  }
}

customElements.define("period-calendar", PeriodCalendar);

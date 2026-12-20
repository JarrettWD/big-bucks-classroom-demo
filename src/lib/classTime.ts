// The class calendar. The data's dates are made up (2115 to 2125); a student only ever sees
// "Year 3, Month 4, day 12". Every date on a screen goes through this file, and this is the only
// one that knows a calendar month's name. calendar.test.ts and the browser tests scan for leaks.

/** The class's first day, and the day after its ten years: the final snapshot. */
export const FIRST_DATE = '2115-01-01';
export const END_DATE = '2125-01-01';
const YEAR_0 = Number(FIRST_DATE.slice(0, 4)) - 1;

export interface ClassDay {
  year: number;
  month: number;
  day: number;
}
/** "2117-04-12" → Year 3, Month 4, day 12 (as numbers). */
export function classDay(date: string): ClassDay {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) throw new Error(`Not a date: "${date}"`);
  return { year: Number(m[1]) - YEAR_0, month: Number(m[2]), day: Number(m[3]) };
}
/** A GIC can run past the class's last day. There's no Year 11, so no day is given. */
export const isAfterClass = (date: string) => date.slice(0, 10) > END_DATE;
const isEnd = (date: string) => date.slice(0, 10) === END_DATE;
const isBefore = (date: string) => date < FIRST_DATE;

const full = (date: string) => {
  const d = classDay(date);
  return `Year ${d.year}, Month ${d.month}, day ${d.day}`;
};

/** A day by itself: "Year 3, Month 4, day 12", "End of Year 10" or "Before Year 1". */
export const formatDay = (date: string) =>
  isBefore(date)
    ? 'Before Year 1'
    : isEnd(date)
      ? 'End of Year 10'
      : isAfterClass(date)
        ? 'After the class ends'
        : full(date);

/** A day after "by", "from" or "until": "…by Year 2, Month 1, day 7", "…by the end of Year 10". */
export const dayWords = (date: string) =>
  isBefore(date)
    ? 'before Year 1'
    : isEnd(date)
      ? 'the end of Year 10'
      : isAfterClass(date)
        ? 'after the class ends'
        : full(date);

/** A day straight after a word like "Ready": "Ready Year 2, Month 1, day 7", "Ready at the end…". */
export const dayPhrase = (date: string) => (isEnd(date) ? 'at the end of Year 10' : dayWords(date));

/** "on Year 3, Month 4, day 12", "at the end of Year 10" or "before Year 1". */
export const onDay = (date: string) =>
  isBefore(date) || date >= END_DATE ? dayPhrase(date) : `on ${full(date)}`;

/** A month: "Year 2, Month 12". */
export function formatMonth(date: string): string {
  const d = classDay(date);
  return `Year ${d.year}, Month ${d.month}`;
}

/** The ways to write a day under a chart, fullest first. */
const within = (write: (d: ClassDay) => string) => (date: string) =>
  isBefore(date) || date >= END_DATE ? formatDay(date) : write(classDay(date));
export const AXIS = {
  day: within((d) => `Year ${d.year}, Month ${d.month}, day ${d.day}`),
  shortDay: within((d) => `Y${d.year} M${d.month} day ${d.day}`),
  month: within((d) => `Year ${d.year}, Month ${d.month}`),
  shortMonth: within((d) => `Y${d.year} M${d.month}`),
  year: within((d) => `Year ${d.year}`),
};

// ---------------------------------------------------------------- dates inside the data's sentences

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const NAMES = MONTHS.flatMap((m) => [m, m.slice(0, 3)]).join('|');
const monthNumber = (name: string) =>
  MONTHS.findIndex((m) => m.slice(0, 3) === name.slice(0, 3)) + 1;

/** The date a sentence means by "Jan 2": the one nearest the day the sentence belongs to. */
function nearest(month: number, day: number, near: string): string {
  const at = Date.parse(`${near.slice(0, 10)}T00:00:00Z`);
  const year = Number(near.slice(0, 4));
  const two = (n: number) => String(n).padStart(2, '0');
  return [year - 1, year, year + 1]
    .map((y) => `${y}-${two(month)}-${two(day)}`)
    .map((date) => ({ date, off: Math.abs(Date.parse(`${date}T00:00:00Z`) - at) }))
    .filter(({ off }) => !Number.isNaN(off)) // Month 2, day 29 isn't in every year
    .reduce((a, b) => (b.off < a.off ? b : a)).date;
}

/**
 * A sentence from the data with its dates in class time: "January: 31 days of interest" becomes
 * "Month 1: 31 days of interest", and "by Jan 7" becomes "by Year 2, Month 1, day 7". `near` is
 * the day the sentence belongs to (the data's sentences leave the year out).
 */
export function rewordDates(text: string, near: string): string {
  return text
    .replace(new RegExp(`\\b(on )?(${NAMES}) (\\d{1,2})\\b`, 'g'), (_all, on, name, day) => {
      const date = nearest(monthNumber(name), Number(day), near);
      return on ? onDay(date) : dayWords(date);
    })
    .replace(new RegExp(`\\b(${NAMES})(?=:)`, 'g'), (name) => `Month ${monthNumber(name)}`);
}

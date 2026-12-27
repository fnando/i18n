import type { StrftimeOptions } from "../typing.js";

const PREFERRED_FORMAT = "%a %b %e %H:%M:%S %Y";

const DEFAULT_OPTIONS: StrftimeOptions = {
  meridian: { am: "AM", pm: "PM" },
  dayNames: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ],
  abbrDayNames: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  monthNames: [
    null,
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  abbrMonthNames: [
    null,
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
};

/**
 * Formats time according to the directives in the given format string.
 * The directives begins with a percent (`%`) character. Any text not listed
 * as a directive will be passed through to the output string.
 *
 * The accepted formats are:
 *
 * ```
 * %a  - The abbreviated weekday name (Sun)
 * %A  - The full weekday name (Sunday)
 * %b  - The abbreviated month name (Jan)
 * %B  - The full month name (January)
 * %c  - Date and time (Sun Apr 26 19:35:44 2009)
 * %d  - Day of the month (01..31)
 * %-d - Day of the month (1..31)
 * %H  - Hour of the day, 24-hour clock (00..23)
 * %-H - Hour of the day, 24-hour clock (0..23)
 * %k  - Hour of the day, 24-hour clock (0..23)
 * %I  - Hour of the day, 12-hour clock (01..12)
 * %-I - Hour of the day, 12-hour clock (1..12)
 * %l  - Hour of the day, 12-hour clock (1..12)
 * %m  - Month of the year (01..12)
 * %-m - Month of the year (1..12)
 * %M  - Minute of the hour (00..59)
 * %-M - Minute of the hour (0..59)
 * %p  - Meridian indicator (AM  or  PM)
 * %P  - Meridian indicator (am  or  pm)
 * %S  - Second of the minute (00..60)
 * %-S - Second of the minute (0..60)
 * %w  - Day of the week (Sunday is 0, 0..6)
 * %y  - Year without a century (00..99)
 * %-y - Year without a century (0..99)
 * %Y  - Year with century
 * %z  - Timezone offset (+0545)
 * %Z  - Timezone offset (+0545)
 * ```
 *
 * @private
 *
 * @param {date} date  The date that must be formatted.
 *
 * @param {string} format The formatting string.
 *
 * @param {StrftimeOptions} options The options that will be used to generate a
 * formatted date string.
 *
 * @returns {string} The formatted date string.
 */
export function strftime(
  date: Date,
  format: string,
  options: Partial<StrftimeOptions> = {},
): string {
  const {
    abbrDayNames,
    dayNames,
    abbrMonthNames,
    monthNames,
    meridian: AM_PM,
    utc,
  } = { ...DEFAULT_OPTIONS, ...options };

  if (Number.isNaN(date.getTime())) {
    throw new Error(
      "strftime() requires a valid date object, but received an invalid date.",
    );
  }

  const weekDay = utc ? date.getUTCDay() : date.getDay();
  const day = utc ? date.getUTCDate() : date.getDate();
  const year = utc ? date.getUTCFullYear() : date.getFullYear();
  const month = (utc ? date.getUTCMonth() : date.getMonth()) + 1;
  const hour = utc ? date.getUTCHours() : date.getHours();
  let hour12 = hour;
  const meridian = hour > 11 ? "pm" : "am";
  const secs = utc ? date.getUTCSeconds() : date.getSeconds();
  const mins = utc ? date.getUTCMinutes() : date.getMinutes();
  const offset = utc ? 0 : date.getTimezoneOffset();
  const absOffsetHours = Math.floor(Math.abs(offset / 60));
  const absOffsetMinutes = Math.abs(offset) - absOffsetHours * 60;
  const timezoneoffset =
    (offset > 0 ? "-" : "+") +
    (absOffsetHours.toString().length < 2
      ? `0${absOffsetHours}`
      : absOffsetHours) +
    (absOffsetMinutes.toString().length < 2
      ? `0${absOffsetMinutes}`
      : absOffsetMinutes);

  if (hour12 > 12) {
    hour12 = hour12 - 12;
  } else if (hour12 === 0) {
    hour12 = 12;
  }

  const pad = (value: number) => value.toString().padStart(2, "0");
  const shortYear = pad(year).slice(-2);

  const directives: Record<string, () => string> = {
    "%a": () => abbrDayNames[weekDay],
    "%A": () => dayNames[weekDay],
    "%b": () => abbrMonthNames[month] as string,
    "%B": () => monthNames[month] as string,
    "%c": () => strftime(date, PREFERRED_FORMAT, options),
    "%d": () => pad(day),
    "%e": () => day.toString(),
    "%-d": () => day.toString(),
    "%H": () => pad(hour),
    "%-H": () => hour.toString(),
    "%k": () => hour.toString(),
    "%I": () => pad(hour12),
    "%-I": () => hour12.toString(),
    "%l": () => hour12.toString(),
    "%m": () => pad(month),
    "%-m": () => month.toString(),
    "%M": () => pad(mins),
    "%-M": () => mins.toString(),
    "%p": () => AM_PM[meridian],
    "%P": () => AM_PM[meridian].toLowerCase(),
    "%S": () => pad(secs),
    "%-S": () => secs.toString(),
    "%w": () => weekDay.toString(),
    "%y": () => shortYear,
    "%-y": () => Number(shortYear).toString(),
    "%Y": () => year.toString(),
    "%z": () => timezoneoffset,
    "%Z": () => timezoneoffset,
  };

  // A single pass keeps text inserted by one directive from being read as another.
  return format.replace(
    /%-?[a-z]/gi,
    (match) => directives[match]?.() ?? match,
  );
}

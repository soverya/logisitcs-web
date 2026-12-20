import { LOCALE } from './locale.ts'

// Pickup dates are calendar dates: parsed and formatted in UTC, so no time zone can shift them.
const calendarDate = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDate = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const parseDate = (date: string) => new Date(`${date}T00:00:00Z`)

/** Today as YYYY-MM-DD in UTC, which is how the API judges pickup windows. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function isBeforeTodayUtc(date: string, now?: Date): boolean {
  return date < todayUtc(now)
}

export function formatDate(date: string): string {
  return calendarDate.format(parseDate(date))
}

/** A pickup window, leaving out what both dates share: "22 – 24 Dec 2026". */
export function formatDateRange(from: string, to: string): string {
  return shortDate.formatRange(parseDate(from), parseDate(to))
}

/** Formats an API timestamp in the user's own time zone. */
export function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

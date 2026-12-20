// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest'
import {
  formatDate,
  formatDateRange,
  formatTimestamp,
  isBeforeTodayUtc,
  todayUtc,
} from './dates.ts'

afterEach(() => vi.unstubAllEnvs())

test('today is the UTC date even when the local date is already tomorrow', () => {
  vi.stubEnv('TZ', 'Asia/Tokyo')
  const now = new Date('2026-12-20T22:30:00Z')
  expect(now.getDate()).toBe(21) // the zone really is ahead

  expect(todayUtc(now)).toBe('2026-12-20')
  expect(isBeforeTodayUtc('2026-12-20', now)).toBe(false)
  expect(isBeforeTodayUtc('2026-12-19', now)).toBe(true)
})

test.each(['America/Los_Angeles', 'UTC', 'Pacific/Kiritimati'])(
  'a pickup date is not shifted in %s',
  (zone) => {
    vi.stubEnv('TZ', zone)
    expect(formatDate('2026-12-22')).toBe('22 December 2026')
  },
)

test('a timestamp is shown in the local time zone', () => {
  vi.stubEnv('TZ', 'Asia/Tokyo')
  expect(formatTimestamp('2026-12-20T22:30:00Z')).toMatch(/21 Dec 2026.*07:30/)
})

test.each([
  ['2026-12-22', '2026-12-24', /^22\s*–\s*24 Dec 2026$/],
  ['2026-12-30', '2027-01-02', /^30 Dec 2026.+2 Jan 2027$/],
  ['2026-12-22', '2026-12-22', /^22 Dec 2026$/],
])('a pickup window from %s to %s is shown without repeating itself', (from, to, shown) => {
  vi.stubEnv('TZ', 'America/Los_Angeles')
  expect(formatDateRange(from, to)).toMatch(shown)
})

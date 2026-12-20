export type Tone = 'live' | 'agreed' | 'closed'

// One entry per API status, so a status looks the same on listings, offers and bookings.
export const STATUSES = {
  OPEN: { label: 'Open', tone: 'live' },
  PENDING: { label: 'Pending', tone: 'live' },
  ACTIVE: { label: 'Active', tone: 'live' },
  BOOKED: { label: 'Booked', tone: 'agreed' },
  ACCEPTED: { label: 'Accepted', tone: 'agreed' },
  COMPLETED: { label: 'Completed', tone: 'agreed' },
  CANCELLED: { label: 'Cancelled', tone: 'closed' },
  REJECTED: { label: 'Rejected', tone: 'closed' },
  DECLINED: { label: 'Declined', tone: 'closed' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'closed' },
} as const satisfies Record<string, { label: string; tone: Tone }>

export type Status = keyof typeof STATUSES

/** For use inside a sentence. */
export const statusWord = (status: Status) => STATUSES[status].label.toLowerCase()

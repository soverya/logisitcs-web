import type { Booking } from '../../api/types.ts'

/** The company either had its offer accepted (the booker) or posted the listing (the owner). */
export function describeSide(booking: Booking, companyId: string) {
  return booking.booker_company_id === companyId
    ? { isOwner: false, label: 'Your offer was accepted', counterpart: booking.owner_company }
    : { isOwner: true, label: 'You posted this listing', counterpart: booking.booker_company }
}

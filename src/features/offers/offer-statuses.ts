import type { OfferStatus } from '../../api/types.ts'

export const OFFER_STATUSES: readonly OfferStatus[] = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'DECLINED',
  'WITHDRAWN',
]

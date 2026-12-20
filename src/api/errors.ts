export type ErrorDetail = { field: string; message: string }

type ApiErrorInit = {
  /** HTTP status, or 0 when no usable response arrived. */
  status: number
  code: string
  message: string
  details?: ErrorDetail[]
}

export class ApiError extends Error {
  override name = 'ApiError'
  readonly status: number
  readonly code: string
  readonly details: ErrorDetail[]

  constructor({ status, code, message, details = [] }: ApiErrorInit) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

const SESSION_CODES = new Set(['not_authenticated', 'invalid_token', 'token_expired'])

export function isSessionError(error: ApiError): boolean {
  return error.status === 401 && SESSION_CODES.has(error.code)
}

/** The action was refused because of the item's state or owner, so what is on screen may be stale. */
export function isStaleItemError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return error.status === 403 || (error.status === 409 && error.code !== 'email_already_registered')
}

const SESSION_ENDED = 'Your session has ended. Sign in again to continue.'

const NOT_FOUND = 'Not found, or not available to your company.'
const INVALID = 'Some of the details were not accepted. Check them and try again.'

const MESSAGES_BY_CODE = new Map([
  ['network', 'Could not reach the freight exchange. Check your connection and try again.'],
  ['invalid_credentials', 'The email or password is incorrect.'],
  ['not_authenticated', SESSION_ENDED],
  ['invalid_token', SESSION_ENDED],
  ['token_expired', SESSION_ENDED],
  ['forbidden', 'Your company cannot do this. The current state is shown.'],
  ['not_found', NOT_FOUND],
  ['validation_error', INVALID],
  ['email_already_registered', 'This email address already has an account.'],
  ['pending_offer_exists', 'Your company already has a pending offer on this listing.'],
  ['listing_not_open', 'This listing is no longer open.'],
  ['listing_expired', 'The pickup window of this listing has passed.'],
  ['offer_not_pending', 'This offer is no longer pending.'],
  ['booking_not_active', 'This booking is no longer active.'],
  ['illegal_status_transition', 'The status of this listing no longer allows this.'],
])

const MESSAGES_BY_STATUS = new Map([
  [400, 'The request was not accepted. Check what you entered and try again.'],
  [401, 'You need to sign in to do this.'],
  [403, 'Your company does not have access to this.'],
  [404, NOT_FOUND],
  [409, 'This item changed before your action went through. The current state is shown.'],
  [422, INVALID],
  [429, 'Too many requests. Wait a moment and try again.'],
])

const FALLBACK = 'Something went wrong. Try again.'

export const hasOwnMessage = (code: string) => MESSAGES_BY_CODE.has(code)

/** The text to show for a failure: by code, then by status. Never the API's own message. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return FALLBACK
  return MESSAGES_BY_CODE.get(error.code) ?? MESSAGES_BY_STATUS.get(error.status) ?? FALLBACK
}

/**
 * Splits `422` details into errors for the form's inputs, in form order so the first is the one to
 * focus, and a summary for fields the form does not show. An error on a group, such as
 * `destination`, goes to the group's first input.
 */
export function mapFieldErrors(details: ErrorDetail[], formFields: readonly string[]) {
  const placed = details.map(({ field, message }) => ({
    field: formFields.includes(field)
      ? field
      : (formFields.find((name) => name.startsWith(`${field}.`)) ?? field),
    message,
  }))
  return {
    fields: formFields.flatMap((field) => placed.find((detail) => detail.field === field) ?? []),
    summary: placed.filter((detail) => !formFields.includes(detail.field)),
  }
}

/** The item is missing or hidden (`404`), or the ID in the address is malformed (`422`). */
export const isNotAvailable = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 422)

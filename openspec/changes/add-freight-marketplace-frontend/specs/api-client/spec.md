# Spec Delta

## Purpose

Defines how the frontend talks to the Logistics API: how it authenticates requests, interprets the error envelope, converts money and decimals, and keeps data fresh without push.

## ADDED Requirements

### Requirement: Same-origin API access
The app SHALL send every API request to a path on its own origin (`/api/v1/...` and `/health`), which is proxied to the Logistics API, so that no request depends on CORS headers.

#### Scenario: Request goes through the app origin
- **WHEN** the app requests the listing search
- **THEN** the browser sends the request to `/api/v1/listings` on the app's own origin, not to `http://localhost:8000`

### Requirement: Bearer token on authenticated requests
The app SHALL attach `Authorization: Bearer <access_token>` to every request except register, sign-in and health, and SHALL NOT send a token on those three.

#### Scenario: Authenticated request carries the token
- **GIVEN** the user is signed in
- **WHEN** the app requests `/api/v1/me`
- **THEN** the request carries the current access token as a bearer token

#### Scenario: Sign-in request carries no token
- **WHEN** the app posts to `/api/v1/auth/token`
- **THEN** the request carries no `Authorization` header

### Requirement: Errors are handled by code
The app SHALL read the `error.code` field of every non-2xx response and decide its behavior from that code and the HTTP status. It SHALL NOT branch on `error.message`, and SHALL NOT show `error.message` to users as the main error text.

#### Scenario: Known code drives the message
- **WHEN** an action fails with `409` and code `pending_offer_exists`
- **THEN** the app shows its own text explaining that the company already has a pending offer on this listing, and offers a way to view or withdraw it

#### Scenario: Unknown code falls back by status
- **WHEN** a response carries a code the app does not recognise
- **THEN** the app shows the generic message for that HTTP status

#### Scenario: Response without an error envelope
- **WHEN** a request fails with a network error or a body that is not the error envelope
- **THEN** the app shows a connection error with a retry action and keeps the user's input

### Requirement: Validation errors attach to fields
For a `422` response, the app SHALL map each `details[].field` entry to the matching form input and show its message beside that input. It SHALL show any detail with no matching input in a summary at the top of the form, and SHALL move focus to the first invalid input.

#### Scenario: Nested field error
- **WHEN** creating a listing returns `422` with a detail for field `origin.country`
- **THEN** the error appears beside the origin country input and that input receives focus

#### Scenario: Error for a field the form does not show
- **WHEN** a `422` detail names a field with no input on the form (for example `listing_id`)
- **THEN** the message appears in the form's error summary

### Requirement: Authentication failures end the session
When any authenticated request returns `401` with code `not_authenticated`, `invalid_token` or `token_expired`, the app SHALL end the session and send the user to sign-in. Sign-in SHALL remember the page the user was on, so they return there afterwards.

#### Scenario: Token expires mid-session
- **WHEN** a request returns `401 token_expired`
- **THEN** the stored token is discarded, the user is taken to sign-in with a message that the session ended, and after signing in they return to the page they were on

### Requirement: Conflicts refetch the current state
When an action returns `409` (other than `email_already_registered`), the app SHALL refetch the affected listing, offer or booking, show its current state, and explain why the action could not be done.

#### Scenario: Offer accepted elsewhere
- **WHEN** the owner presses accept and the API returns `409 offer_not_pending`
- **THEN** the app reloads the offers on that listing, shows the offer's new status, and states that the offer is no longer pending

### Requirement: Hidden and missing items look the same
The app SHALL show a `404` on any item as "not found or not available to your company", and SHALL NOT state that the item does not exist.

#### Scenario: Opening a listing that is no longer visible
- **WHEN** the user opens a listing link and the API returns `404`
- **THEN** the page says the listing is not found or not available to the user's company, and links back to search

### Requirement: Forbidden actions are explained
When an action returns `403 forbidden`, the app SHALL tell the user that their company cannot perform that action on this item, and SHALL refetch the item.

#### Scenario: Forbidden action
- **WHEN** an action returns `403 forbidden`
- **THEN** the app says the company may not do this and shows the item's current state

### Requirement: Money in euro cents
The app SHALL treat every `price_minor` as an integer number of euro cents. It SHALL display prices as euros with two decimals and a euro sign, in the interface language's number format. It SHALL convert user-entered euro amounts to integer cents without floating-point rounding errors.

#### Scenario: Displaying a price
- **WHEN** a listing has `price_minor` 125000
- **THEN** it is shown as €1,250.00 (English formatting)

#### Scenario: Entering a price
- **WHEN** the user types `1250.5` into a price input
- **THEN** the request sends `price_minor` 125050

#### Scenario: Too many decimals
- **WHEN** the user types a price with more than two decimal places
- **THEN** the input shows a validation message and nothing is sent

#### Scenario: Missing asking price
- **WHEN** a listing has `price_minor` null
- **THEN** it is shown as "No asking price", not as €0.00

### Requirement: Decimal quantities stay exact
The app SHALL keep `volume_m3` and `loading_meters` as the decimal strings the API returns. It SHALL display them without float conversion artefacts, and SHALL send user input as strings with at most two decimal places.

#### Scenario: Loading metres shown as given
- **WHEN** a listing has `loading_meters` "13.60"
- **THEN** the interface shows 13.6 m (or 13.60 m), never 13.600000000000001

### Requirement: Dates and timestamps
The app SHALL treat pickup dates as calendar dates with no time zone. It SHALL compute "today" for pickup rules in UTC, as the API does. It SHALL display timestamps (`created_at`, `expires_at`) in the user's local time zone.

#### Scenario: Pickup date has no time shift
- **WHEN** a listing has `pickup_from` "2026-12-22"
- **THEN** it is shown as 22 December 2026 for a user in any time zone

#### Scenario: Today near midnight
- **GIVEN** the local date is 21 December but the UTC date is 20 December
- **WHEN** the user picks a pickup window ending 20 December
- **THEN** the form accepts it, matching the API's UTC rule

### Requirement: Polling for changes
The API has no push, so the app SHALL refresh offer and booking data by polling while the relevant page is visible. It SHALL pause polling while the browser tab is hidden, and SHALL refresh as soon as the tab becomes visible again.

#### Scenario: Tab hidden
- **WHEN** the user switches to another browser tab
- **THEN** polling stops until the tab is visible again, and then one refresh runs at once

#### Scenario: Polling failure
- **WHEN** a poll request fails
- **THEN** the data already on screen stays visible with a note that it could not be refreshed, and the next poll still runs

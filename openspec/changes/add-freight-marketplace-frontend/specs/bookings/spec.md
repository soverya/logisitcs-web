# Spec Delta

## Purpose

Shows the bookings a company is party to, from either side (as the listing owner or as the company whose offer was accepted), and lets each side cancel or complete them as the API allows.

## ADDED Requirements

### Requirement: Bookings list
The Bookings page SHALL list `GET /api/v1/bookings`, newest first, with a status filter that defaults to Active. Each row SHALL show:
- the agreed price;
- the status;
- the booking date;
- the user's side, and the other company's name;
- the listing's route and pickup window, when that listing is visible.

The page SHALL poll every 60 seconds while visible.

#### Scenario: Both sides in one list
- **WHEN** the company has one booking on its own listing and one booking on another company's listing
- **THEN** both appear: the first marked "You posted this listing", the second marked "Your offer was accepted"

#### Scenario: Counterpart cancels
- **WHEN** a poll finds an Active booking changed to Cancelled
- **THEN** the row shows Cancelled, and a notice says the other party cancelled it

### Requirement: Side is derived from the booker
The app SHALL treat the company as the booker when `booker_company_id` equals the current company's ID. Otherwise it SHALL treat the company as the listing owner, and SHALL use this to decide which actions to show.

#### Scenario: Booker side
- **WHEN** `booker_company_id` matches the current company
- **THEN** the booking shows a cancel action while Active, and no complete action

#### Scenario: Owner side
- **WHEN** `booker_company_id` does not match the current company
- **THEN** the booking shows both cancel and complete actions while Active

### Requirement: Booking detail without a detail endpoint
The API has no single-booking endpoint, so the app SHALL open a booking from the list data. It SHALL load the listing with `GET /api/v1/listings/{listing_id}`, and SHALL keep a booking link working after reload by finding the booking by ID in the list.

#### Scenario: Reloading a booking link
- **WHEN** the user reloads a booking's page
- **THEN** the app loads the bookings list, finds the booking by ID, and shows it with its listing

#### Scenario: Booking not in the list
- **WHEN** the booking ID is not in the company's bookings
- **THEN** the page says the booking is not found or not available to the company

### Requirement: Cancel a booking
After confirmation, either party SHALL be able to cancel an Active booking (`POST /api/v1/bookings/{id}/cancel`). The confirmation SHALL say that the listing will reopen for new offers, and that the offers rejected at booking time will stay rejected.

#### Scenario: Owner cancels
- **WHEN** the listing owner confirms cancelling an active booking
- **THEN** the booking shows Cancelled, and the listing shows Open again

#### Scenario: Booker cancels
- **WHEN** the booker confirms cancelling
- **THEN** the booking shows Cancelled, and the booker's accepted offer stays Accepted in My offers

#### Scenario: Already ended
- **WHEN** cancel returns `409 booking_not_active`
- **THEN** the app reloads the bookings list and shows the booking's current status

### Requirement: Complete a booking
After confirmation, only the listing owner SHALL be able to mark an Active booking completed (`POST /api/v1/bookings/{id}/complete`). Afterwards, the booking and its listing SHALL both show Completed.

#### Scenario: Complete
- **WHEN** the owner confirms completing an active booking
- **THEN** the booking shows Completed, and so does its listing

#### Scenario: Complete refused
- **WHEN** complete returns `403` or `409 booking_not_active`
- **THEN** the app explains why, and shows the booking's current status

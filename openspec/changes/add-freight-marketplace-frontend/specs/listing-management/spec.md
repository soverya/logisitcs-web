# Spec Delta

## Purpose

Lets a company post cargo or spare capacity as a listing, read any listing it may see, edit or cancel its own open listings, and find its own listings again despite the API having no "my listings" endpoint.

## ADDED Requirements

### Requirement: Create a listing
The new-listing form SHALL post to `POST /api/v1/listings`, and on `201` SHALL open the new listing's detail page. It SHALL collect:
- **Required:** kind, load type, origin and destination (city and country), weight in kg, and a pickup window.
- **Optional:** volume in m³, pallets, loading metres, and an asking price in euros.

#### Scenario: Successful post
- **WHEN** the user submits a valid listing
- **THEN** the listing is created and its detail page opens showing status Open

#### Scenario: No asking price
- **WHEN** the user leaves the price empty
- **THEN** the request omits `price_minor`, and the listing shows "No asking price"

### Requirement: Listing form validation
Before sending, the form SHALL apply these API rules:
- destination differs from origin (city compared ignoring case, together with the country);
- weight is a whole number from 1 to 1,000,000;
- pallets is a whole number from 1 to 10,000;
- volume and loading metres are above 0, with at most 2 decimals;
- price is above 0;
- the pickup end is not before its start, nor before today (UTC).

#### Scenario: Same origin and destination
- **WHEN** origin and destination are both "riga, LV" and "Riga, LV"
- **THEN** the destination field says it must differ from the origin, and nothing is sent

#### Scenario: Pickup window in the past
- **WHEN** the pickup end date is before today (UTC)
- **THEN** the date field says the window must not end in the past

#### Scenario: Server rule the client missed
- **WHEN** the API still returns `422`
- **THEN** each error is placed beside its field, as the api-client capability defines

### Requirement: Listing detail
The listing page SHALL load `GET /api/v1/listings/{id}` and show every field, the status and the posted time. The actions it shows SHALL depend on the user's role:
- **Owner of an Open listing:** edit, cancel, and the offers on it.
- **Other company on an Open listing:** the offer form, or that company's existing pending offer.
- **Any other case:** no actions.

#### Scenario: Owner views own open listing
- **WHEN** the owner opens an Open listing
- **THEN** the page shows edit and cancel actions and the offers section

#### Scenario: Another company views an open listing
- **WHEN** a non-owner opens an Open listing
- **THEN** the page shows the offer form, and no edit or cancel actions

#### Scenario: Booked listing for the booker
- **WHEN** the company holding the booking opens a Booked listing
- **THEN** the page shows the listing read-only, with a link to its booking

### Requirement: Edit an open listing
The owner SHALL be able to edit an Open listing in the same form as create. The app SHALL send `PATCH /api/v1/listings/{id}` with only the changed fields. Clearing an optional field SHALL send `null` for it. Moving the pickup window into the past is checked only when the pickup dates were changed.

#### Scenario: Change the price only
- **WHEN** the owner changes the asking price and saves
- **THEN** the request body contains only `price_minor`, and the detail page shows the new price

#### Scenario: Remove the asking price
- **WHEN** the owner clears the price and saves
- **THEN** the request sends `"price_minor": null`, and the listing shows "No asking price"

#### Scenario: Listing booked while editing
- **WHEN** saving returns `409 listing_not_open`
- **THEN** the app reloads the listing, shows its current status, and keeps the unsaved input visible for reference with no save action

### Requirement: Cancel an open listing
After confirmation, the owner SHALL be able to cancel an Open listing (`POST /api/v1/listings/{id}/cancel`). The confirmation SHALL say how many pending offers will be rejected. A Booked listing SHALL instead show that its booking must be cancelled first, with a link to that booking.

#### Scenario: Cancel with pending offers
- **GIVEN** the listing has 2 pending offers
- **WHEN** the owner confirms cancellation
- **THEN** the listing shows Cancelled, and its offers show Rejected

#### Scenario: Cancel refused
- **WHEN** cancel returns `409 illegal_status_transition`
- **THEN** the app reloads the listing and shows its current status

### Requirement: Finding own listings
The My listings page SHALL combine two sources:
- listings this browser remembers creating;
- listings referenced by the company's bookings.

It SHALL load each one, drop any that return `404`, group them by status, and state that listings posted from other browsers or devices may be missing.

#### Scenario: Listing created here appears
- **WHEN** the user creates a listing and opens My listings
- **THEN** that listing appears under Open

#### Scenario: Booked listing from another device
- **WHEN** a listing posted from another device has a booking
- **THEN** it appears on My listings through the company's bookings

#### Scenario: Completeness notice
- **WHEN** My listings is shown
- **THEN** the page states that open listings posted from other browsers may not appear, and points to Find listings, where they are marked as the company's own

### Requirement: Expired open listings
An Open listing whose pickup end is before today (UTC) can no longer take offers, so the app SHALL label it "Pickup window passed" and SHALL NOT show the offer form on it.

#### Scenario: Owner views an expired listing
- **WHEN** the owner opens an Open listing whose pickup window has passed
- **THEN** it is labelled "Pickup window passed", and edit (to move the dates) and cancel are still available

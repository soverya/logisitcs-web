# Spec Delta

## Purpose

Covers sealed offers from both sides: a bidding company makes, tracks and withdraws its offers, and a listing owner reviews the offers on its listing and accepts or declines them.

## ADDED Requirements

### Requirement: Make an offer
On an Open listing owned by another company, the app SHALL offer a form that posts to `POST /api/v1/listings/{id}/offers`. When the listing has an asking price, the form SHALL offer that price by default (by omitting `price_minor`), or a different price in euros. When the listing has no asking price, a price SHALL be required.

#### Scenario: Offer at the asking price
- **WHEN** the user submits the form without changing the price on a listing priced €1,250.00
- **THEN** the request body omits `price_minor`, and the new offer shows €1,250.00 Pending

#### Scenario: Counter-offer
- **WHEN** the user enters 1180 and submits
- **THEN** the request sends `price_minor` 118000

#### Scenario: Listing without a price
- **WHEN** the listing has no asking price and the price input is empty
- **THEN** the form asks for a price and sends nothing

### Requirement: Offer failures explained
When making an offer fails, the app SHALL explain the reason in its own words and refresh the listing. The reasons are:
- **`409 listing_not_open`:** no longer open.
- **`409 listing_expired`:** the pickup window has passed.
- **`409 pending_offer_exists`:** the company already has a pending offer; show it, with a withdraw action.
- **`422` on `listing_id`:** the user's own listing.

#### Scenario: Already offered
- **WHEN** the API returns `409 pending_offer_exists`
- **THEN** the page shows the company's existing pending offer, with its price and a withdraw action

### Requirement: One pending offer shown per listing
When the company already has a Pending offer on a listing, the listing page SHALL show that offer instead of the offer form. The page SHALL find the offer by matching the listing ID in `GET /api/v1/offers?status=PENDING`.

#### Scenario: Returning to a listing
- **GIVEN** the company made a pending offer on a listing yesterday
- **WHEN** the user opens that listing
- **THEN** the page shows "Your offer: €1,180.00, Pending" with a withdraw action, and no offer form

### Requirement: My offers
The My offers page SHALL list the company's offers from `GET /api/v1/offers`, newest first. It SHALL offer a status filter that defaults to Pending. Each row SHALL show the price, status, date, and the listing's route when that listing is still visible. It SHALL poll every 60 seconds while visible.

#### Scenario: Offer accepted while watching
- **WHEN** a poll finds that one of the company's offers changed to Accepted
- **THEN** the row shows Accepted, a notice says the offer was accepted, and it links to the booking named by the offer's `booking_id`

#### Scenario: Listing no longer visible
- **WHEN** an offer's listing returns `404`
- **THEN** the row still shows the offer, with "Listing not available" in place of the route

#### Scenario: Rejected offer explained
- **WHEN** an offer is Rejected
- **THEN** the row explains that it was closed because another offer was accepted or the listing was cancelled

### Requirement: Withdraw an offer
After confirmation, the offerer SHALL be able to withdraw its own Pending offer (`POST /api/v1/offers/{id}/withdraw`).

#### Scenario: Withdraw
- **WHEN** the user confirms withdrawing a pending offer
- **THEN** the offer shows Withdrawn, and the listing page shows the offer form again

#### Scenario: Withdraw too late
- **WHEN** withdraw returns `409 offer_not_pending`
- **THEN** the app reloads the offer and shows its current status

### Requirement: Offers on my listing
On its own listing, the owner SHALL see the offers from `GET /api/v1/listings/{id}/offers`, newest first. Each offer SHALL show its price, its difference from the asking price, the offering company's name and its status. The owner SHALL be able to filter by status, and the list SHALL poll every 30 seconds while visible and the listing is Open.

#### Scenario: New offer arrives
- **WHEN** a poll returns a pending offer that was not shown before
- **THEN** it appears in the list and is announced to assistive technology without moving focus

#### Scenario: Price compared with the asking price
- **WHEN** the asking price is €1,250.00 and an offer is €1,180.00
- **THEN** the offer shows €70.00 below the asking price

#### Scenario: No offers yet
- **WHEN** an Open listing has no offers
- **THEN** the section says that offers appear here as companies bid, and that the list refreshes on its own

### Requirement: Accept an offer
After confirmation, the owner SHALL be able to accept a Pending offer on an Open listing (`POST /api/v1/offers/{id}/accept`). The confirmation SHALL state how many other pending offers will be rejected. On success, the app SHALL show the new booking and refresh the listing and its offers.

#### Scenario: Accept
- **WHEN** the owner confirms accepting an offer
- **THEN** the listing shows Booked, the accepted offer shows Accepted, the other pending offers show Rejected, and a link to the booking appears

#### Scenario: Accept loses a race
- **WHEN** accept returns `409 listing_not_open` or `409 offer_not_pending`
- **THEN** the app reloads the listing and its offers, and explains that the listing or offer changed before the accept went through

#### Scenario: Accept after the window
- **WHEN** accept returns `409 listing_expired`
- **THEN** the page explains that the pickup window has passed, and suggests editing the dates

### Requirement: Decline an offer
After confirmation, the owner SHALL be able to decline a Pending offer (`POST /api/v1/offers/{id}/decline`). The listing stays Open.

#### Scenario: Decline
- **WHEN** the owner confirms declining an offer
- **THEN** that offer shows Declined, and the other offers are unchanged

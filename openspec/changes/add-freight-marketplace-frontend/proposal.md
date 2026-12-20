# Proposal

## Why

The Logistics API (contract at commit `168da17`) already runs a sealed-offer freight marketplace: companies post cargo or spare truck capacity, other companies bid, the owner accepts one bid and a booking follows. There is no frontend for it. Today the only screen in this repo is a static style reference (`index.html`, studied from cargo.lt) that shows features the API does not serve. This change specifies a browser app built on the API exactly as it exists now. It keeps that reference's visual language and drops its unsupported features.

## What Changes

- A new browser application for carriers, shippers and forwarders, covering every flow the API supports:
  - sign up, sign in and session expiry;
  - search open listings with filters, sorting and cursor paging;
  - post, edit and cancel a listing (`CARGO` or `CAPACITY`);
  - make and withdraw offers as a bidder, and review, accept and decline offers as a listing owner;
  - view, cancel and complete bookings from either side.
- One shared way of talking to the API:
  - bearer token;
  - errors handled by `code`;
  - `422` field errors placed next to their inputs;
  - `409` answered by refetching the item;
  - `404` shown as "not available to you";
  - money in euro cents, decimals as strings;
  - polling instead of push.
- An app shell (top bar, labelled sidebar, sign-in guard) styled with the existing Hallmark Coral tokens (`tokens.css`, `base.css`). Every data region has loading, empty, error and full states.
- The static `index.html` stays as a style reference only. Its country-count matrix, Road/Sea/Air modes, company search, unpaid invoices, debt collection and community feed are **out of scope**, because the API has no endpoints for them.

## Capabilities

### New Capabilities

- `app-shell`: application frame, navigation, the sign-in guard for private routes, the four data states, and URL-held view state.
- `api-client`: how the app calls the API. Covers auth header, error envelope handling, money and decimal conversion, and polling rules.
- `account-session`: registration, sign-in, the current user and company, session expiry and sign-out.
- `listing-search`: finding bookable listings with filters, sorting and cursor pagination.
- `listing-management`: creating, viewing, editing and cancelling the company's own listings, and finding them again.
- `offers`: making and withdrawing offers as a bidder; listing, accepting and declining offers as a listing owner.
- `bookings`: listing bookings from both sides, and cancelling and completing them.

### Modified Capabilities

None. The project has no existing specs.

## Impact

- **New code:** the whole frontend application; the framework choice is recorded in `design.md`. Styling reuses `tokens.css` and `base.css`. `index.html`, `app.css` and `app.js` remain as the style reference and are not part of the app.
- **API dependency:** the frontend is built against the API at `168da17`; the API's `/openapi.json` is the source of truth where the two documents disagree.
- **Dev setup:** the API sends no CORS headers, so the app is served same-origin through a dev proxy to `http://localhost:8000`. This change targets local development only; production hosting is decided later.
- **Known API gaps the frontend works around.** Each could become a backend request later:
  - **No "my listings" endpoint.** Own listings are found through bookings and through IDs this browser remembers creating; the list is marked as possibly incomplete.
  - **No company names on listings, offers or bookings.** Other companies are shown by a short identifier; your own is shown as your company.
  - **No refresh token.** Sessions end after about 30 minutes and the user signs in again; unsaved form input is kept.
  - **No push.** Offers and bookings are polled.
  - **No pagination on offers and bookings.** Those lists load whole.

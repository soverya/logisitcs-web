# Tasks

## 1. Project setup

- [x] 1.1 Move `index.html`, `app.css` and `app.js` into `reference/` and update `.hallmark/` notes to point there; verify the reference still renders from `reference/index.html`
- [x] 1.2 Scaffold a Vite React TypeScript app at the repo root with strict TypeScript; verify `npm run dev` serves a page and `npm run build` succeeds
- [x] 1.3 Configure `server.proxy` for `/api` and `/health` to `http://localhost:8000`; verify `fetch('/health')` from the dev page returns `{ "status": "ok" }` with the API running
- [x] 1.4 Copy `tokens.css` and `base.css` into `src/styles/` unchanged, import them at the entry, and add the General Sans (Fontshare) and Geist Mono (Google Fonts) `<link>` tags to `index.html`; verify in the browser that body text renders in General Sans and the page uses the Coral paper colour
- [x] 1.5 Add Vitest, Testing Library, MSW, Playwright, ESLint and Prettier with npm scripts (`test`, `test:e2e`, `lint`, `typecheck`); verify each script runs on the empty app
- [x] 1.6 Add `npm run api:types` (openapi-typescript from `/openapi.json`) and commit the generated `src/api/schema.d.ts` plus an `openapi.json` snapshot; verify `npm run typecheck` passes and the types include `Listing`, `Offer` and `Booking`

## 2. API client and data rules (api-client)

- [x] 2.1 Implement the fetch client: same-origin paths, bearer token except on register/sign-in/health, error envelope parsed to `ApiError`, network failures as `code: "network"`; verify with unit tests for each branch
- [x] 2.2 Implement the error-code message table and status fallbacks; verify a unit test covers every code in the contract and an unknown code
- [x] 2.3 Implement the `422` details-to-field mapper (dotted paths, unknown fields to the summary); verify with unit tests using `origin.country` and `listing_id`
- [x] 2.4 Implement money parsing and formatting (cents, exact, two decimals at most, "No asking price"); verify unit tests for `1250.5 → 125050`, `125000 → €1,250.00`, three-decimal rejection and null
- [x] 2.5 Implement decimal string and date helpers (UTC today, date-only display); verify unit tests for `"13.60"`, the near-midnight UTC case and a date shown without a time-zone shift
- [x] 2.6 Set up TanStack Query with the shared defaults (no background polling, refetch on focus, `401` session handling, `409` invalidation hook); verify with an MSW test where a `409` triggers a refetch of the item

## 3. UI primitives and shell (app-shell)

- [x] 3.1 Build the Button, Field, Input, Select, Tabs, StatusBadge, Money, CompanyLabel and ConfirmDialog primitives with all eight control states and keyboard support; verify component tests for focus, disabled and Escape-to-close, and run `sloplint --scope app` with 0 FAIL
- [x] 3.2 Build DataState (loading, empty, error with retry, full); verify a component test cycles through all four states
- [x] 3.3 Build the shell (top bar with Post cargo and Post capacity, company name, account menu, labelled sidebar with the current page marked, menu below 60rem); verify component tests for `aria-current`, the menu toggle and Escape, and a Playwright check at 390px and 1440px
- [x] 3.4 Add routing with a protected layout and `?next=` redirect; verify tests for a deep link while signed out and a signed-in user opening `/sign-in`
- [x] 3.5 Change CompanyLabel to show the company name the API returns, with "your company" on the own company; verify component tests for both

## 4. Accounts and session (account-session)

- [x] 4.1 Build the registration form with client rules and the country picker, register then sign in then load `/me`; verify MSW tests for success, `409 email_already_registered` and a short password
- [x] 4.2 Build sign-in with token and `expires_at` stored in `sessionStorage` and return to `next`; verify tests for success, `invalid_credentials` and keeping the email filled in
- [x] 4.3 Implement the session store (reload keeps the session, an expired token on load is discarded, sign-out clears the token, cached queries and drafts); verify unit and component tests for each scenario
- [x] 4.4 Implement the expiry notice two minutes before `expires_at`, with sign-in in place that keeps the page; verify with a fake-timer test
- [x] 4.5 Implement draft saving and restoring for listing and offer forms keyed by company; verify a test where a draft survives a `401 token_expired` and is restored after sign-in, and is deleted on sign-out

## 5. Listing search (listing-search)

- [x] 5.1 Build the results table (kind, load type, route, pickup window, weight and size, price, own-listing marker) and row links; verify a component test against an MSW page of listings
- [x] 5.2 Build the filter bar with URL-held state, validation (weight and date ranges), the maximum-price note and the exact-city hint; verify tests that filters produce the right query string and survive a reload
- [x] 5.3 Add sorting and direction, with unpriced listings left in API order; verify a test that the sort sends `sort=price_minor&direction=asc` and resets the pages
- [x] 5.4 Add cursor paging with "Show more" (`limit=50`), the end-of-list message and stale-cursor recovery on `422 cursor`; verify MSW tests for three pages, the last page and the stale cursor
- [x] 5.5 Add the empty state with the clear-city-filter action; verify a test with a city filter that returns no results

## 6. Listing management (listing-management)

- [x] 6.1 Build the listing form (create mode) with Zod rules mirroring the API and `422` mapping; verify tests for same origin and destination, a past pickup window, a server `422` and a successful create opening the detail page
- [x] 6.2 Build the listing detail page with role-based actions (owner, other company, booker read-only, "Pickup window passed"); verify a component test for each role and status
- [x] 6.3 Add edit mode sending only changed fields, `null` for cleared optional fields, and `409 listing_not_open` handling; verify tests that inspect the PATCH body
- [x] 6.4 Add cancel with a confirmation stating the number of pending offers, the booked-listing link to its booking, and `409 illegal_status_transition` handling; verify MSW tests
- [x] 6.5 Build My listings from `GET /listings/mine` with status tabs held in the URL (default Open), "Show more" paging and the empty state; verify MSW tests for the default status, a changed status, a second page and no listings

## 7. Offers (offers)

- [x] 7.1 Build the offer form (asking price by omitting `price_minor`, a counter-offer in euros, a required price when the listing has none) and the existing-pending-offer view; verify tests for the three price cases and for `pending_offer_exists`
- [x] 7.2 Map offer failures (`listing_not_open`, `listing_expired`, `422 listing_id`) to their own messages, refreshing the listing; verify MSW tests for each
- [x] 7.3 Build My offers with a status filter (default Pending), the listing route or "Listing not available", the Rejected explanation, a 60 s poll and the accepted notice linking to the booking through `booking_id`; verify tests with fake timers and a status change between polls
- [x] 7.4 Add withdraw with confirmation and `offer_not_pending` handling; verify MSW tests
- [x] 7.5 Build the owner's offers section (newest first, a status filter, the difference from the asking price, company labels, a 30 s poll while Open, a live-region announcement for new offers, the empty state); verify tests with fake timers
- [x] 7.6 Add accept with a confirmation counting the other pending offers, showing the booking afterwards, and handling races (`listing_not_open`, `offer_not_pending`, `listing_expired`); verify MSW tests that check the invalidated listing, offers and bookings
- [x] 7.7 Add decline with confirmation; verify that a test leaves the other offers unchanged

## 8. Bookings (bookings)

- [x] 8.1 Build the bookings list (status filter defaulting to Active, side labels from `booker_company_id`, the other company's name, listing route, 60 s poll, the counterpart-cancelled notice); verify tests for both sides and a status change between polls
- [x] 8.2 Build the booking detail page from list data, working after a reload and showing "not available" when missing; verify tests for reload and an unknown ID
- [x] 8.3 Add cancel (either side, confirmation about the listing reopening) and complete (owner only), with `403` and `booking_not_active` handling; verify MSW tests that check both the booking and the listing status after each action

## 9. Integration checks

- [x] 9.1 Run the Playwright end-to-end flow against a local API: register company A, post cargo, register company B, offer, A accepts, A completes; verify that every status matches at each step
- [x] 9.2 Run axe in Playwright on every route, and keyboard-only passes on search, the listing form and the offers section; verify there are no serious or critical violations
- [x] 9.3 Run `sloplint --scope app --render --url` on the main routes with the dev server running; verify 0 FAIL, with every REFLEX finding fixed or waived in the stylesheet stamp
- [x] 9.4 Write `README.md` local setup (API running on port 8000, `npm install`, `npm run api:types`, `npm run dev`, test scripts); verify a fresh clone follows it to a working sign-in

## Workflow follow-up

- Archive the change after implementation and review, then confirm the seven capabilities appear under `openspec/specs/`.

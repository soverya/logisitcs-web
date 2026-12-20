# Design

## Context

The repo holds no application code yet. It contains:
- a static style reference: `index.html`, `app.css` and `app.js`;
- the Hallmark Coral tokens: `tokens.css` (palette, type, spacing, motion) and `base.css` (focus, reduced motion, overflow rules).

The backend is the Logistics API at `7611a61`. It publishes `/openapi.json` and sends no CORS headers. Its access token lasts 30 minutes; sign-in also sets a refresh cookie, but no refresh endpoint exists yet, so the app cannot renew a session. Listings, offers and bookings embed the companies' names, and an accepted offer carries its `booking_id`. It has no push, and it returns `404` for items a company may not see. For motivation and scope see `proposal.md`; for behavior see the specs under `specs/`.

## Goals / Non-Goals

**Goals:**
- A single-page app that runs every flow in the specs against a locally running API, through Vite's same-origin dev proxy.
- API types generated from `/openapi.json`, so a contract change shows up as type errors, not runtime surprises.
- One place each for error mapping, money conversion, polling and session handling, so pages do not reimplement them.
- The visual language of the style reference, reusing `tokens.css` and `base.css` unchanged.

**Non-Goals:**
- Server-side rendering or SEO. Every page except sign-in and registration is behind authentication.
- Offline support, or optimistic updates beyond what the specs ask for.
- Internationalisation beyond English. Formatting goes through `Intl`, so other languages can be added later.
- Turning the static style reference into components. It stays as a reference only.
- Production hosting and deployment: reverse proxy, CSP headers and the hosting setup are deferred. `vite build` must still succeed, but nothing is deployed in this change.

## Decisions

### 1. Vite, React and TypeScript, as a client-rendered SPA
Vite's dev server proxies `/api` and `/health` to `http://localhost:8000` (`server.proxy`), which settles CORS during development. React and TypeScript give typed components and access to the libraries below.
- **Next.js:** rejected, because SSR and server components add deploy and runtime complexity with no benefit behind a login.
- **Plain HTML and JS like the reference:** rejected, because the state, forms and polling needs are too large to manage without a framework.

### 2. Routing with React Router
Routes:

| Path | Page |
|---|---|
| `/sign-in`, `/register` | public |
| `/` | Find listings |
| `/listings/new` | create |
| `/listings/:id` | detail |
| `/listings/:id/edit` | edit |
| `/my/listings` | My listings |
| `/my/offers` | My offers |
| `/bookings` | Bookings |
| `/bookings/:id` | booking detail |

A protected layout route renders the shell and redirects to `/sign-in?next=<path>` when there is no session. Filters and tabs live in search parameters, read through a schema parse, so a bad URL falls back to defaults instead of crashing.
- **TanStack Router:** a strong alternative with typed search parameters, rejected only to keep the dependency set familiar. Revisit if search-parameter typing becomes painful.

### 3. Server state in TanStack Query
TanStack Query covers four needs:
- **Caching** of every API read.
- **Polling:** `refetchInterval` handles the 30 s and 60 s polls. Its default `refetchIntervalInBackground: false` pauses polling while the tab is hidden, and refetch-on-focus gives the "refresh on return" scenario.
- **Search paging:** `useInfiniteQuery` handles the cursor, with `initialPageParam: undefined` and `getNextPageParam: (p) => p.next_cursor`. Filters, sort and direction are part of the query key, so changing any of them resets the paging.
- **Refreshing after writes:** every mutation invalidates the keys it affects, and a `409` response invalidates the item's key, so the current state is refetched as the spec requires.

| Mutation | Keys invalidated |
|---|---|
| accept | the listing, its offers, bookings, my offers |
| cancel booking | bookings, the listing |
| complete | bookings, the listing |

- **Hand-written `useEffect` fetching:** rejected, because it means re-implementing caching, deduplication and focus-aware polling.
- **Redux Toolkit Query:** rejected, because it is heavier and adds nothing here.

### 4. API types generated; a thin, hand-written client
`openapi-typescript` generates `src/api/schema.d.ts` from `/openapi.json`; an npm script regenerates it from the running API. A small client wraps `fetch`. It:
- prefixes same-origin paths;
- adds the bearer token, except on register, sign-in and health;
- parses the error envelope into an `ApiError { status, code, message, details }`;
- treats a non-envelope failure as `ApiError { status: 0, code: "network" }`.

A central handler reacts to `401` session codes by ending the session. Per-code user messages live in one table keyed by `code`, so no page shows `error.message`.
- **`openapi-fetch` or orval-generated hooks:** viable, but the generated hooks would fight the cache and invalidation design. Generating types only keeps that design in our hands.

### 5. Forms with React Hook Form and Zod
Zod schemas mirror the API rules: lengths, ranges, decimal places, origin differing from destination, and the pickup window measured against today in UTC. React Hook Form drives the inputs. On a `422`, each `details[].field` (a dotted path such as `origin.country`) maps straight to `setError` on the same path. Unknown paths go to a form-level summary, and focus moves to the first error.

For edits (PATCH), the form's "dirty fields" decide the request body. A cleared optional field sends `null`.
- **Controlled forms by hand:** rejected, because the listing form has about 14 fields with cross-field rules.

### 6. Exact money and decimals
`price_minor` stays an integer in cents everywhere inside the app.
- **Input:** euros are parsed by splitting on the decimal separator, never with `parseFloat * 100`, and more than two decimal places are rejected.
- **Display:** `Intl.NumberFormat(locale, { style: "currency", currency: "EUR" })`.

`volume_m3` and `loading_meters` stay strings. They are only reformatted for display, by trimming trailing zeros, and are sent as validated strings. Pickup dates stay `YYYY-MM-DD` strings and are formatted without being turned into a `Date` in local time. "Today" comes from `new Date().toISOString().slice(0, 10)`, which is UTC.

### 7. Session in `sessionStorage`, drafts in `localStorage`
- **The token and its `expires_at`** go in `sessionStorage`. They survive a reload in the same tab (the spec) and are cleared when the tab closes. An `httpOnly` cookie is not possible: the API only accepts a bearer header, and it is on another origin with no CORS.
- **A session store** (a React context) holds the token, `/me` and a timer that raises the expiry notice 2 minutes before `expires_at`. Signing in again from that notice swaps the token without unmounting the page.
- **Form drafts** go in `localStorage`, keyed `draft:<company_id>:<form>`. They are saved on each change while a listing or offer form is dirty, deleted on successful submit, and deleted for that company on deliberate sign-out.

**Rejected:** keeping the token in memory only, because it fails the reload requirement, and keeping it in `localStorage`, because it lives longer than needed and is shared across tabs.

### 8. Styling: the Hallmark tokens plus CSS Modules
`tokens.css` and `base.css` are imported once at the app entry, unchanged. Components use CSS Modules that read only the token variables. No literal colours or font families appear outside `tokens.css`. Shared primitives cover the patterns the specs repeat:
- Button: primary, card and quiet variants, with all eight states;
- Input, Select, Field;
- Tabs;
- StatusBadge;
- DataState: the loading, empty, error and full wrapper;
- ConfirmDialog;
- Money;
- CompanyLabel.

Hallmark `sloplint` runs over `src/**/*.css` and the built pages, with `--scope app`.
- **Tailwind:** rejected, because the token system already exists as CSS variables and utility classes would duplicate it.

### 9. My listings reads the API's own-listings endpoint
`GET /listings/mine` returns the company's listings in every status, newest first, with a `status` filter and cursor paging. The page shows one status at a time, as tabs held in the URL (default Open), and pages with the same `useInfiniteQuery` approach as search.
- **Loading every status and grouping on the client:** rejected, because with cursor paging a group would look complete when it is not.

Company names come from the embedded `company`, `offerer_company`, `owner_company` and `booker_company` objects, so no extra requests are needed. Links from an accepted offer to its booking use the offer's `booking_id`.

### 10. Testing
- **Unit tests (Vitest):** money and decimal parsing, the UTC "today" rule, error-code mapping, and mapping `422` details to fields.
- **Component and flow tests:** Testing Library with MSW handlers that return the API's real envelopes, for every spec scenario that does not need the real backend.
- **End-to-end (Playwright):** a small set against a locally running API: sign up, post cargo, a second company offers, accept, complete.
- **Accessibility:** axe checks in the Playwright runs.

### 11. Fonts: General Sans
General Sans (400, 500, 600) is the interface face, as in the Coral tokens; Geist Mono (400, 500) is used only for figures in tables. Both load from their font services (Fontshare and Google Fonts) through `<link>` tags in `index.html`, with `display=swap`, exactly as the style reference does. `tokens.css` keeps the system-font fallbacks, so the app stays usable when the font services are unreachable.
- **Self-hosting:** deferred to the production work, together with CSP.

### 12. Local development only
The supported setup is: the Logistics API running on `http://localhost:8000`, and `npm run dev` serving the app with the proxy. `vite preview` is used only to check that the build works. Production serving is out of scope (see Non-Goals).

### Source layout
```
src/
  api/        schema.d.ts (generated), client.ts, errors.ts, queries/ (one file per resource)
  session/    session store, expiry notice, route guard
  lib/        money.ts, decimals.ts, dates.ts, drafts.ts
  ui/         primitives (Button, Field, Tabs, StatusBadge, DataState, ConfirmDialog, Money, CompanyLabel)
  shell/      top bar, sidebar, layout
  features/   auth/, search/, listings/, offers/, bookings/
  styles/     tokens.css, base.css (copied unchanged from the repo root)
```

## Risks / Trade-offs

- **A token in `sessionStorage` is readable by injected script.**
  - Mitigation now: no inline scripts, no `dangerouslySetInnerHTML`, and the 30-minute token lifetime. A strict CSP comes with the production work.
  - Long-term: the API should move to `httpOnly` cookies.
- **The API is still changing.** Its plan adds a refresh endpoint, listing summaries on offers and bookings, a single-booking endpoint, and pagination on offers and bookings.
  - Mitigation: regenerate the types with `npm run api:types`; changed shapes show up as type errors. Paginated offer and booking lists would need a follow-up change here.
- **Polling load grows with open tabs and users.**
  - Mitigation: polls pause in hidden tabs and run only on pages that need them.
  - Long-term: a `changed_since` filter or push on the API.
- **The generated types drift from the running API.**
  - Mitigation: an npm script regenerates them, and CI checks for a diff against a pinned `openapi.json` snapshot.
- **An offer's listing returns `404`**, because the listing is no longer visible after another company was booked. My offers then shows "Listing not available" (spec).
  - Mitigation: none needed; this is accepted, and it is not cached as an error.
- **Each row in the offer and booking lists triggers a listing request.** Lists are short today and responses are cached by listing ID.
  - Long-term: embed listing summaries in the API, as listed in the API gap summary.

## Migration Plan

This is a new application, so there is no data migration.
1. Add the app under `src/` with its own `package.json` at the repo root.
2. Move the style reference files into `reference/`, so they are not mistaken for the app.
3. No deployment in this change; the app runs locally with `npm run dev`.

## Open Questions

- **Production hosting** (reverse proxy, CSP, self-hosted fonts) is deferred to a later change. It changes no app behavior, since the app already calls the API only through same-origin paths.

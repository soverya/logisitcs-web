# Spec Delta

## Purpose

Lets any signed-in company find listings that can be booked now — open cargo or open truck capacity on a route — using the API's filters, sort orders and cursor pagination.

## ADDED Requirements

### Requirement: Search results table
The home page SHALL list results from `GET /api/v1/listings` in a table. Each row SHALL show:
- kind (cargo or capacity) and load type;
- origin and destination (city and country);
- pickup window;
- weight, and pallets or loading metres when present;
- asking price, or "No asking price".

Each row SHALL open the listing's detail page.

#### Scenario: Results load
- **WHEN** a signed-in user opens Find listings with no filters
- **THEN** the first page of open, bookable listings is shown in the API's default order: by pickup start, earliest first

#### Scenario: Own listing in results
- **WHEN** a result belongs to the user's company
- **THEN** the row is marked as the company's own listing, and its detail page shows owner actions instead of the offer form

### Requirement: Search filters
The page SHALL offer the following filters, and SHALL send only filters that have a value:
- origin country and destination country;
- origin city and destination city (exact match, any case);
- kind;
- load type;
- maximum price (in euros, sent as cents);
- minimum and maximum weight;
- a pickup date range.

#### Scenario: Route filter
- **WHEN** the user sets origin country Poland and destination country Latvia and applies the filters
- **THEN** the request includes `origin_country=PL&destination_country=LV`, and the results restart from the first page

#### Scenario: Maximum price hides unpriced listings
- **WHEN** the user sets a maximum price
- **THEN** the filter area notes that listings without an asking price are excluded

#### Scenario: Invalid range
- **WHEN** the minimum weight is greater than the maximum weight, or the date range ends before it starts
- **THEN** the filter shows a validation message and no request is sent

#### Scenario: Clearing filters
- **WHEN** the user clears all filters
- **THEN** the URL loses its filter parameters, and the unfiltered first page loads

### Requirement: City filters are exact
City filters match exactly (ignoring case), so the city inputs SHALL say this, for example "Exact city name". The empty state SHALL suggest removing the city filter when it is set.

#### Scenario: No match on a partial city
- **WHEN** a search with city "Wars" returns no results
- **THEN** the empty state says city names must match exactly, and offers to clear the city filter

### Requirement: Sorting
The user SHALL be able to sort by pickup date, price or newest. Each sort can run in ascending or descending order. Listings without a price SHALL appear last when sorting by price, as the API returns them, and the interface SHALL NOT reorder them.

#### Scenario: Sort by price
- **WHEN** the user sorts by price, lowest first
- **THEN** the request sends `sort=price_minor&direction=asc`, results restart from the first page, and unpriced listings appear after priced ones

### Requirement: Cursor pagination
The page SHALL load further results with a "Show more" control that appends the next page. The next request SHALL use the previous response's `next_cursor` with unchanged filters, sort and direction. When `next_cursor` is null, the control SHALL disappear and the list SHALL say that it has ended.

#### Scenario: Loading the next page
- **WHEN** the user chooses "Show more"
- **THEN** the next page is requested with the same filters, sort and direction plus `cursor`, and its rows are added below the current ones

#### Scenario: Last page
- **WHEN** a response has `next_cursor` null
- **THEN** no "Show more" control is shown, and the list says that every matching listing is shown

#### Scenario: Stale cursor
- **WHEN** a request with a cursor returns `422` for field `cursor`
- **THEN** the app discards the loaded pages and reloads from the first page with the current filters

### Requirement: Changing filters or sort resets paging
Any change to filters, sort or direction SHALL discard the loaded rows and cursor, and SHALL load the first page again.

#### Scenario: Sort changed after paging
- **GIVEN** the user has loaded three pages
- **WHEN** the user changes the sort
- **THEN** only the first page for the new sort is shown

### Requirement: Page size
The page SHALL request 50 results per page.

#### Scenario: Page size sent
- **WHEN** any search request is made
- **THEN** it includes `limit=50`

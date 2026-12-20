# Spec Delta

## Purpose

Provides the frame every signed-in page sits in: navigation, route protection, the shared loading, empty, error and full states, view state kept in the URL, and the visual and accessibility baseline taken from the Hallmark style reference.

## ADDED Requirements

### Requirement: Public and private routes
The app SHALL keep sign-in and registration public, and SHALL require a session for every other page. Opening a private page without a session SHALL lead to sign-in, and SHALL return the user to that page after signing in.

#### Scenario: Deep link while signed out
- **WHEN** a signed-out user opens a link to a listing
- **THEN** sign-in is shown, and after a successful sign-in the listing opens

#### Scenario: Signed-in user opens sign-in
- **WHEN** a signed-in user opens the sign-in page
- **THEN** the app goes to the home page

### Requirement: Navigation
The signed-in shell SHALL show a top bar and a labelled navigation with these destinations:
- Find listings (the home page)
- My listings
- My offers
- Bookings

The top bar SHALL show two equal actions, "Post cargo" and "Post capacity", plus the company name and an account menu with sign out. The navigation SHALL mark the current destination.

#### Scenario: Current page is marked
- **WHEN** the user is on My offers
- **THEN** My offers is marked as the current page in the navigation, and exposed to assistive technology as the current page

#### Scenario: Post actions open the form preset
- **WHEN** the user chooses "Post capacity"
- **THEN** the new-listing form opens with kind set to capacity

### Requirement: Narrow screens
Below a width of 60rem, the navigation SHALL collapse behind a menu button. Every table SHALL keep the column that names the row and the column that acts on it in view, either by scrolling the other columns or by restacking rows.

#### Scenario: Menu on a phone
- **WHEN** the viewport is 390px wide and the user opens the menu
- **THEN** the navigation destinations are listed, and pressing Escape closes the menu and returns focus to the menu button

### Requirement: Four data states
Every region that loads data SHALL have four states:
- **Loading:** a placeholder shaped like the expected content.
- **Empty:** says what belongs there and offers the one action that fills it.
- **Error:** says what failed, with a retry.
- **Full:** shows the data.

#### Scenario: Empty bookings
- **WHEN** the company has no bookings
- **THEN** the bookings page explains that accepted offers appear here and links to Find listings

#### Scenario: Load error with retry
- **WHEN** a list fails to load
- **THEN** the region shows the error and a retry action, and retrying shows the loading state again

### Requirement: View state in the URL
Filters, sort order, the selected tab and status filters SHALL be stored in the page URL. Reloading or sharing the URL SHALL reproduce the same view. Cursor pages are excluded, because cursors are opaque and short-lived.

#### Scenario: Shared search link
- **WHEN** a user copies the URL of a filtered search and another signed-in user opens it
- **THEN** the same filters and sort are applied, starting from the first page

### Requirement: Status shown as text
Listing, offer and booking statuses SHALL be shown as readable words, with a visual treatment that does not rely on colour alone. Each status uses the same treatment everywhere it appears.

#### Scenario: Status badge
- **WHEN** an offer is `REJECTED`
- **THEN** it is shown with the word "Rejected", not only a colour

### Requirement: Actions shown only when allowed
An action control SHALL be shown only when both of these hold:
- the item's status allows that action;
- the user's company has the role the action needs (listing owner, offerer, or booking party).

The control SHALL NOT be shown disabled for a reason the user cannot change.

#### Scenario: Bidder sees no accept button
- **WHEN** a company views its own offer on another company's listing
- **THEN** no accept or decline controls are shown; only withdraw is shown, and only while the offer is pending

### Requirement: Confirmation before irreversible actions
The app SHALL ask for confirmation before each of these actions:
- cancelling a listing;
- accepting an offer;
- declining an offer;
- withdrawing an offer;
- cancelling a booking;
- completing a booking.

The confirmation SHALL state the consequence, for example "Accepting rejects the 3 other pending offers".

#### Scenario: Accept confirmation names the side effect
- **GIVEN** a listing has 4 pending offers
- **WHEN** the owner chooses to accept one
- **THEN** the confirmation says the other 3 pending offers will be rejected and the listing will be booked

### Requirement: Company identity display
The app SHALL show every company by the name the API returns with the listing, offer or booking. It SHALL add the label "your company" to the user's own company. The same company SHALL get the same label everywhere.

#### Scenario: Another company's offer
- **WHEN** the owner views an offer whose `offerer_company` is named "Nordic Freight"
- **THEN** the offer shows "Nordic Freight"

#### Scenario: Own company
- **WHEN** an item belongs to the user's company
- **THEN** its name is shown with the label "your company"

### Requirement: Visual and accessibility baseline
Every page SHALL meet these rules:
- use the Hallmark Coral tokens and type from the style reference;
- every interactive element shows a visible focus indicator;
- body text is at least 16px;
- motion respects reduced-motion preferences;
- every form field has a label;
- the interface meets WCAG 2.2 AA contrast.

#### Scenario: Keyboard-only use
- **WHEN** a user moves through any page using only the keyboard
- **THEN** every control can be reached in a logical order and shows a visible focus indicator

#### Scenario: Reduced motion
- **WHEN** the operating system asks for reduced motion
- **THEN** transitions and loading animations are removed or reduced to instant changes

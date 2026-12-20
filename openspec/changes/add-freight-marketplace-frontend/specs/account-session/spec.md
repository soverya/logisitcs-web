# Spec Delta

## Purpose

Lets a company register, lets its users sign in and out, keeps track of the current user and company, and handles the API's short-lived, non-refreshable access token.

## ADDED Requirements

### Requirement: Register a company
The app SHALL provide a registration form with company name, company country, email and password, and SHALL submit it to `POST /api/v1/auth/register`. Client-side checks SHALL match the API's rules: company name 1–200 characters, a two-letter country, a valid email, and a password of 10–128 characters.

#### Scenario: Successful registration signs the user in
- **WHEN** the user submits valid registration details and the API returns `201`
- **THEN** the app signs in with the same email and password, loads `/api/v1/me`, and opens the signed-in home page

#### Scenario: Email already registered
- **WHEN** registration returns `409 email_already_registered`
- **THEN** the email input shows that this address already has an account and offers a link to sign in

#### Scenario: Password too short
- **WHEN** the user enters a password shorter than 10 characters
- **THEN** the form shows the rule beside the password input and sends nothing

#### Scenario: Country chosen from a list
- **WHEN** the user picks the company country
- **THEN** the input offers countries by name and sends their ISO 3166-1 alpha-2 code

### Requirement: Sign in
The app SHALL provide a sign-in form with email and password that posts to `POST /api/v1/auth/token`. It SHALL store the returned access token and its `expires_at`, then load `/api/v1/me`.

#### Scenario: Successful sign-in
- **WHEN** valid credentials are submitted
- **THEN** the app stores the token, loads the current user and company, and goes to the page the user came from, or to the home page

#### Scenario: Wrong credentials
- **WHEN** sign-in returns `401 invalid_credentials`
- **THEN** the form says the email or password is incorrect, without saying which, and keeps the email filled in

### Requirement: Current user and company
While signed in, the app SHALL keep the current user and company from `/api/v1/me`, and SHALL show the company name and user email in the shell. It SHALL use `company.id` to decide which listings, offers and bookings belong to the user's company.

#### Scenario: Identity shown
- **GIVEN** the user is signed in
- **WHEN** any signed-in page loads
- **THEN** the top bar shows the company name, and the account menu shows the user's email

### Requirement: Session survives reload but not sign-out
The session SHALL survive a page reload in the same tab until the token expires. Sign-out SHALL delete the token and all cached company data on the client, and return to the sign-in page. The API has no logout endpoint.

#### Scenario: Reload keeps the session
- **GIVEN** the user is signed in and the token has not expired
- **WHEN** the user reloads the page
- **THEN** the user stays signed in on the same page

#### Scenario: Sign out
- **WHEN** the user chooses sign out
- **THEN** the token and cached data are removed, and the sign-in page is shown

#### Scenario: Expired token on load
- **WHEN** the app starts with a stored token whose `expires_at` is in the past
- **THEN** the token is discarded and the sign-in page is shown

### Requirement: Warning before the session ends
The token cannot be refreshed, so the app SHALL warn the user about two minutes before `expires_at`. The warning SHALL say that the session is ending and offer to sign in again without leaving the page.

#### Scenario: Expiry warning
- **WHEN** the token has two minutes or less left
- **THEN** a non-blocking notice says the session ends soon and offers "Sign in again"

#### Scenario: Re-authenticate in place
- **WHEN** the user signs in again from the notice
- **THEN** a new token replaces the old one, and the current page and any form input stay as they were

### Requirement: Unsaved input survives session expiry
If the session ends while a listing or offer form has unsaved input, the app SHALL keep that input. After the user signs in again on the same browser, the app SHALL restore the input in the same form.

#### Scenario: Draft restored after expiry
- **GIVEN** the user has filled in half of the new-listing form
- **WHEN** the session expires and the user signs in again
- **THEN** the new-listing form opens with the earlier input restored, and nothing has been submitted

#### Scenario: Draft discarded on sign-out
- **WHEN** the user signs out on purpose
- **THEN** saved drafts are deleted

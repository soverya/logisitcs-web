# logistics-web

The web app for the freight exchange: companies post cargo and truck capacity, make offers on each
other's listings, and follow the bookings that result. It is a React single-page app on top of the
Logistics API.

## Run it locally

You need Node 22.12 or newer, and the Logistics API running on port 8000. To check the API:

```bash
curl http://127.0.0.1:8000/health
```

Then install and start the app:

```bash
npm install
npm run api:types
npm run dev
```

Open http://127.0.0.1:5173, choose **Create an account**, and register a company. That also signs
you in. To try both sides of an offer, register a second company in a private window.

- `npm run api:types` regenerates `openapi.json` and `src/api/schema.d.ts` from the running API. Run
  it again whenever the API changes; `npm run typecheck` then shows what the app has to follow.
- The browser only talks to the dev server, which forwards `/api` to the API, because the API allows
  no other origins. If the API runs elsewhere, set `API_URL` for both commands, for example
  `API_URL=http://127.0.0.1:9000 npm run dev`.
- The dev server always uses port 5173, and stops with an error if the port is taken.

## Check it

| Command                | What it does                                                 |
| ---------------------- | ------------------------------------------------------------ |
| `npm test`             | Unit and component tests. They need no API.                  |
| `npm run test:e2e`     | Browser tests with axe. They need the API and Google Chrome. |
| `npm run typecheck`    | TypeScript                                                   |
| `npm run lint`         | ESLint                                                       |
| `npm run format:check` | Prettier                                                     |
| `npm run build`        | Type-checks and builds to `dist/`                            |

The browser tests start the dev server if it is not running. Each run registers new companies, with
made-up details, in the database of the API it talks to, so point them at a development API only.

## Where things are

- `src/features/`: the pages, by subject (search, listings, offers, bookings, accounts)
- `src/api/`: the HTTP client, generated types, error messages and queries
- `src/session/`: the signed-in session, sign-in and route guards
- `src/ui/`, `src/shell/`: shared controls, and the frame around every page
- `src/styles/`: design tokens; the visual reference is in `reference/`
- `openspec/`: the specs and the plans for changes

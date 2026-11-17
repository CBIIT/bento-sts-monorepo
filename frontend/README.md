# MDB frontend

React/TypeScript SPA for Browse Models, backed by the existing FastAPI STS API. The visual reference is the dated [MDB design snapshot](../.sdlc/design/2026-11-12/design.md), particularly `model-browser-dark-mode.svg`. Styles use the official USWDS CSS package and a scoped dark MDB theme. USWDS fonts/assets are bundled locally; no CDN is required.

## Local development

The normal preview uses the actual MDB connection in the existing private `backend/.env`. Keep URL/user/password on the backend only. Start its API from the repository root:

```sh
env -u NEO4J_MDB_URI -u NEO4J_MDB_USER -u NEO4J_MDB_PASS STS_CACHE_TTL=60 backend/.venv/bin/uvicorn bento_sts.sts:app --env-file backend/.env --host 127.0.0.1 --port 28000
```

Do not commit the `.env` file. The isolated fixture stack in `qa/browse-models/` is for QA only, not the normal MDB preview. Stop the live API before switching port 28000 to the explicit fixture configuration; never seed the live MDB.

Use Node 22.12+ (or a supported newer even-numbered release) and npm from `frontend/`:

```sh
npm ci
npm run generate:api
npm run dev
```

`generate:api` uses `../backend/.venv/bin/python` by default; install the backend package/dependencies first. Set `STS_PYTHON` to select another interpreter. Generation imports FastAPI OpenAPI with dummy connection settings; it does not query a database. Alternatively supply a local schema file with `npm run generate:api -- /absolute/path/openapi.json`. Both routes canonicalize the JSON and regenerate `src/api/schema.d.ts`; do not edit generated files manually.

Development serves `http://127.0.0.1:25173`. Requests to `/api/*` proxy to `http://127.0.0.1:28000/*`. Set `BE_API_BASE_URL` in `frontend/.env` to change that target, then restart Vite. Copy `.env.example` to `.env` for a fresh checkout. This server-side variable is not exposed to browser code. Database credentials belong only in the API environment.

The explicitly selected `vite.config.ts` and `playwright.browse.config.ts` avoid pre-existing generated configuration files. Builds write to `build/`, preserving the pre-existing untracked `dist/` directory.

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

The E2E command requires the dedicated local UI/API/Neo4j fixture stack and installed Playwright Chromium. See the repository's local stack instructions before running it. Mocked component tests do not replace that integration run.

## Behavior

- Default current-model cards; optional older versions, model inclusion/exclusion, name/version sorting and pagination.
- Header totals and cards are derived from the complete `/v2/models/?include_counts=true` array. The frontend caches this inventory independently of search/filter/sort/page state for 60 seconds.
- Filter search finds model names to select; it is not a global data search.
- Hash URL preserves model filters, version toggle, sort, pagination, and model/version detail navigation across reload/history.
- Detail view resolves model/version existence through the inventory, then loads nodes, properties, and permissible values through existing STS endpoints. Existing zero-node versions, missing entities, and request failures have distinct states.
- Search Terms, Compare Models and Global Search are labeled coming soon, as approved for this delivery.
- Release-date sort is omitted until the API has an approved date source. Model display names fall back to the model name supplied by the API.
- Loading, empty, error/retry, responsive layout, accessible labels and keyboard focus are explicit.

## Container

Build with context `frontend/`. The image serves assets on port 8080 and proxies `/api/` to the `api:8000` container. The UI image contains no database credentials. `nginx.conf` uses SPA fallback for application routes.

## Design-system source

The public [USWDS developer documentation](https://designsystem.digital.gov/documentation/developers/) describes the installed distribution. [NCIDS developer guidance](https://designsystem.cancer.gov/get-started/developers) requires authenticated GitHub package access for its npm distribution; this implementation uses the confirmed USWDS option and preserves the MDB Figma styling. It does not claim full NCIDS branding or Section 508 certification.

## Scoped design QA

The E2E suite includes `e2e/design-review.spec.ts`, which captures Browse Models at desktop/tablet/mobile widths with its original Figma SVG attached, checks overflow, and exercises the existing detail destination. Passing this test confirms evidence capture, not design approval. QA compares the applicable layout, typography, colors, spacing, and controls separately. The 2026-11-30 entity-detail update adds linked detail views, a directed relationship graph, and browser PDF printing. See the [verification plan](../.sdlc/tasks/DATATEAM-801/verification-plan.md).

## Choose the API with .env

The frontend always runs with `npm run dev` (or `npm run build:preview`).
Set only `BE_API_BASE_URL` in `frontend/.env`, then restart the frontend:

```dotenv
# Actual backend
BE_API_BASE_URL=http://127.0.0.1:28000
# For the snapshot server, use http://127.0.0.1:28001 instead.
```

For backend-free development, start `npm run mocks:serve` in another terminal
and set `BE_API_BASE_URL=http://127.0.0.1:28001`. The snapshot API listens on
loopback port 28001 (`MOCK_API_PORT` overrides the port). It provides the captured
model inventory and every captured version's node list, without a database.
The frontend sends `/api/*` to Vite, which strips `/api` and forwards to the
configured API. Both real and mock APIs use `/v2/*` routes. No mock flag or
special Vite mode is needed. This setting applies to Vite dev/preview; deployed
Nginx routing remains configured separately in `nginx.conf`.

Browser MSW interception has been removed; old MSW registrations are unregistered
on page load. Reload existing tabs after updating. MSW remains in the API-client
unit tests to simulate success, empty data, and errors.

Responses are stored in `src/mocks/snapshot.json`, with their capture timestamp.
To refresh them from the actual backend, run:

```sh
BE_API_BASE_URL=http://127.0.0.1:28000 npm run mocks:capture
```

The explicit override avoids capturing from the mock server when `.env` points
there. Capture only performs GET requests and replaces the snapshot after all
requests complete. These are separate reads, not a transactional database export.
Review the data diff before committing. The snapshot covers Browse Models and
model details, not all STS endpoints. Unsupported requests return 501 and unknown
model node lists return 404. Mock responses include `X-Mock-API: snapshot` so
routing can be checked in browser developer tools. Production JS excludes fixtures.

## Entity-detail design (live Figma, 2026-11-30)

The detail flow now uses the live Figma entity header, shared blue sidebar,
Nodes and Properties / Relationships tabs, collapsible node/property groups,
one-node-at-a-time control, and linked node, property, and term views.
PDF Export opens the browser print dialog with print-specific styles; choose
Save as PDF. Hash routes retain the catalog filters and support direct reload.

Reference: [MDB entity section](https://www.figma.com/design/GRMUjXZMnGKCopFpyVbrLv/MDB-design?node-id=200-5008).
Implementation: `src/features/details/`, with typed API helpers in `src/api/details.ts`.
Static detail icons are downloaded Figma assets in `public/assets/mdb/detail/`.

Data limits are explicit: the current STS Node response has no description,
PropertyResponse has no display label, and Term has no definition
or cross-origin concept mapping. These fields show “Not provided”; design sample
text, dates, CDE IDs, and graph edges are not substituted for real data.
The Relationships tab uses `GET /v2/model/{model}/version/{version}/relationships`
to render actual `has_src` → `has_dst` connections and stored multiplicity, with
zoom, node links, and an accessible relationship list. Deploy the updated backend
before switching from the local mock to a live API. The relationship
snapshot was read from the connected MDB and verified against catalog counts;
227 versions matched. CDS 10.0.1-ab522d2 has an incomplete snapshot and returns 503
instead of a misleading empty graph. No database writes were performed. The property CDE endpoint (`.../node/{node}/property/{property}/cdes`) follows
`has_concept` / `represents` to caDSR terms, scoped by model, version, node and
property. It returns all associations; the FE links each exact ID/version to the
existing CDE-PV endpoint. Missing versions are shown without a detail link.
Unassociated properties and service failures have distinct states. Direct CDE
routes validate the property association before showing details. Deploy this
backend change before switching the FE to a live API that lacks the new route.

The model/node snapshot alone does not include property/term/CDE requests. After
deploying the new backend routes, capture those separately from that API and
restart the mock server:

```sh
BE_API_BASE_URL=https://sts-dev.cancer.gov npm run mocks:capture-details
# Default: current model versions. Select versions, or all history:
BE_API_BASE_URL=https://sts-dev.cancer.gov npm run mocks:capture-details -- PSDC@1.0.0
BE_API_BASE_URL=https://sts-dev.cancer.gov npm run mocks:capture-details -- --all
```

`detailModelVersions` and `detailsCapturedAt` in the snapshot record coverage.
Actual 404 responses are retained. Uncaptured requests still fail explicitly;
the mock API never silently forwards them to a live backend.

Run `npm run test:e2e:details` with the mock API and FE preview running to verify the recorded PSDC detail flow, responsive layout, and accessibility. Unit tests run with `npm test`. `detailCaptureErrors` records upstream non-404 failures; their status is preserved instead of inventing successful data.

The CDE snapshot contains 5,780 property association responses and 981 CDE details.
`cdesCapturedAt` and `cdesSource` record provenance. Official value-set values and
caDSR NCIt mappings are read from MDB; synonyms are not captured except in the
exact deployed API response for CDE 16979765 version 1 used in browser verification.

The relationship canvas uses MIT-licensed React Flow (`@xyflow/react`) with custom
Figma-style nodes and edges. Drag a node to move it, drag the background to pan,
and scroll/pinch or use the zoom buttons to zoom. Fit view frames all nodes; Reset
restores the initial layout. Positions are temporary UI state and are not written
to the backend. Relationship creation, deletion, and reconnection are disabled.

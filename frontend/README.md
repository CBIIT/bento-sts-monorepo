# MDB frontend

React/TypeScript SPA for Browse Models, backed by the existing FastAPI STS API. The visual reference is the dated [MDB design snapshot](../.sdlc/design/2026-11-12/design.md), with the original frames available through Figma MCP. Styles use the official USWDS CSS package and a scoped dark MDB theme. USWDS fonts/assets are bundled locally; no CDN is required.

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

Development serves `http://127.0.0.1:25173`. An empty `BE_API_BASE_URL` uses internal MSW; a URL proxies `/api/*` to that backend. Set it in `frontend/.env`, then restart Vite. Copy `.env.example` to `.env` for a fresh checkout. This server-side variable is not exposed to browser code. Database credentials belong only in the API environment.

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

The E2E suite includes `e2e/design-review.spec.ts`, which captures Browse Models at desktop/tablet/mobile widths with its Figma reference URL attached, checks overflow, and exercises the existing detail destination. Passing this test confirms evidence capture, not design approval. QA compares the applicable layout, typography, colors, spacing, and controls separately. The 2026-11-30 entity-detail update adds linked detail views, a directed relationship graph, and browser PDF printing. See the [verification plan](../.sdlc/tasks/DATATEAM-801/verification-plan.md).

## Choose the API with .env

The frontend runs with `npm run dev` or `npm run build:preview`.
Leave `BE_API_BASE_URL=` empty in `.env` to use browser-internal MSW.
No backend, separate mock server, database, or snapshot file is needed.
Set a real URL to disable MSW and use the existing `/api` proxy. Restart Vite
when changing it; rebuild for preview/deployment. Mock deployments require HTTPS
or localhost for Service Workers.

The small, hand-written `src/mocks/fixtures.ts` dataset is entirely fictional:
`DEMO_ALPHA`, `DEMO_EMPTY`, and 12 larger domain examples: 14 model names / 27 versions total.
Each larger model has 10 nodes, 62 properties, and 10 relationships. Three fake CDEs
provide 2, 5, and 24 permissible values. All identifiers and values are invented.
Models, nodes, properties, terms, relationships and CDE pages all use these fixtures.
MSW returns 404 for missing identities and 501 for unsupported operations, without
falling back to a real backend. Edit the fixtures to add development scenarios.
Real API/DB snapshots and capture/standalone-server scripts have been removed.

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
before switching from the local mock to a live API. The property CDE endpoint (`.../node/{node}/property/{property}/cdes`) follows
`has_concept` / `represents` to caDSR terms, scoped by model, version, node and
property. It returns all associations; the FE links each exact ID/version to the
existing CDE-PV endpoint. Missing versions are shown without a detail link.
Unassociated properties and service failures have distinct states. Direct CDE
routes validate the property association before showing details. Deploy this
backend change before switching the FE to a live API that lacks the new route.

Run `npm test`, `npm run test:e2e:details` (with the FE preview running), and
`npm run test:e2e:mock` to verify the synthetic detail flows and mock/live switch.

The relationship canvas uses MIT-licensed React Flow (`@xyflow/react`) with custom
Figma-style nodes and edges. Drag a node to move it, drag the background to pan,
and scroll/pinch or use the zoom buttons to zoom. Fit view frames all nodes; Reset
restores the initial layout. Positions are temporary UI state and are not written
to the backend. Relationship creation, deletion, and reconnection are disabled.

Browse Models pagination defaults to 12 cards and supports 24, 48, 96, or All.
Use the page field (Enter or blur) or first/previous/next/last controls to navigate.
Page size and offset are retained in hash URLs and detail-return links. Changing
filters or page size starts at page one. All Results clears model/text filters;
it preserves the version toggle, sorting and cards-per-page preference.

Current rollout: only Browse Models is enabled. View Details controls retain their normal appearance but have no click action,
and direct non-main hash routes return to Browse Models with catalog query state
preserved. Detail components, APIs, mocks and tests remain in the repository.
`App` defaults `detailsEnabled` to false; detail component regression tests explicitly
enable it. The existing detail E2E suite is retained for a future enabled rollout
and is not an acceptance suite for this main-only mode.

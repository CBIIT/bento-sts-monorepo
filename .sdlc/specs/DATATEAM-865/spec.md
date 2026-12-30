# DATATEAM-865 — Link to Swagger docs on STS sidebar

Status: direct local-backend sidebar link implemented; local functional checks passed. Deployed-tier acceptance and live Figma comparison remain outstanding. Source:
[Jira DATATEAM-865](https://tracker.nci.nih.gov/browse/DATATEAM-865), read through
the authenticated browser on 2026-12-30. Target release: bento-sts 3.0.0.

## Objective and source acceptance criteria

Users can reach the STS Swagger API documentation from the existing sidebar.
The production destination is `https://sts.cancer.gov/docs`; every other tier
must open its own backend's documentation rather than defaulting to production.

| ID | Required behavior |
| --- | --- |
| DOCS-1 | Clicking API Documentation opens the Swagger documentation in a new tab, preserving the current STS page. |
| DOCS-2 | Production opens `https://sts.cancer.gov/docs`. Each non-production tier opens the Swagger `/docs` page belonging to that tier. No shared production fallback is allowed. |

## Integration acceptance criteria

The following checks translate the ticket into implementation requirements; they
are not additional quoted Jira criteria.

| ID | Required behavior |
| --- | --- |
| DOCS-3 | Replace the existing unavailable sidebar item with a native link. Retain the API Documentation label and existing position between Compare Models and Global Search. Remove its disabled state, unavailable tooltip and coming-soon announcement. |
| DOCS-4 | The link works in expanded, collapsed and open mobile navigation. Its accessible name identifies API Documentation even when only the icon is visible; keyboard focus and Enter activation work. Use `target="_blank"` with `rel="noopener noreferrer"`. |
| DOCS-5 | Resolve the browser-reachable documentation destination from the deployed tier's routing/configuration. Do not expose container-only upstream names, append `/docs` to `/v2`, or assume the frontend's `/api` proxy also serves Swagger. Record the chosen routing/configuration contract and local-development behavior before implementation. |

## Scope and current implementation gap

`frontend/src/App.tsx` → `BrowseSidebar` previously rendered an unavailable `span`
and included API Documentation in the coming-soon announcement. This was the implementation gap before this change. The disabled behavior recorded in the
[2026-12-08 sidebar observation](../../design/2026-12-08/sidebar.md) was an earlier
user decision; DATATEAM-865 supersedes that behavior requirement. Keep the saved
observation and baseline intact as historical evidence.

Scope is the existing sidebar link and the configuration/routing needed to reach
Swagger. No new documentation page, API endpoint, model data contract, search or
comparison functionality is required. Implementation uses a native link with new-tab semantics; deployment
acceptance remains separate from local checks.

## Design readiness and traceability

Follow the [active design procedure](../../design/README.md) and
[BM-02 component map](../../design/2026-12-08/component-map.md). Relevant saved
nodes in file `GRMUjXZMnGKCopFpyVbrLv`: sidebar instance `221:21125`, expanded
source `211:19229`, collapsed source `211:19360`, API items `625:15968` and
`626:16075`. These identifiers come from the saved observation, not a fresh
inspection.

Figma MCP was unavailable on 2026-12-30; the plugin directory reported Figma
disabled by the administrator. Live source changes and enabled-link appearance
are therefore unverified. Spec/readiness visual checkpoint: BLOCKED. No claim
that the source is unchanged or that this slice is design-complete is made.
Re-query these nodes at readiness, implementation and verification checkpoints;
report changes before frontend implementation and record the enabled interaction
alongside the existing layout reference.

## Verification and unresolved deployment details

- Confirm exact browser-facing documentation origins for each supported tier,
  including any staging tier. Local development is explicitly `http://localhost:8000/docs` per user clarification. The ticket
  specifies only the production URL explicitly; do not invent other hostnames.
- Verify destination resolution for production and every supported non-production
  configuration, including missing configuration, without a production fallback.
- In a real browser, activate the link using pointer and keyboard in expanded,
  collapsed and mobile navigation; verify the new tab URL, loaded Swagger UI and
  preserved original page. Check that API Documentation is no longer announced
  as unavailable.
- Compare affected sidebar states with fresh Figma MCP context and record separate
  functional and visual results. Build/test success or screenshots alone do not
  establish visual parity.
- Keep run evidence under `.sdlc/verification/DATATEAM-865/` locally; never stage
  or commit generated reports, screenshots or logs. Deployment and commits are
  outside this documentation request.

## Implemented navigation and local checks — 2026-12-30

User clarification: local navigation must open `http://localhost:8000/docs`
directly in the new tab's address bar. On `localhost`, `127.0.0.1` or `[::1]`,
the link uses that exact destination. Other hosts use same-origin `/docs`,
keeping each deployed tier on its own host. No Swagger proxy or new configuration
variable is added. Vite and Nginx configurations are unchanged.

Build/typecheck, lint and all 29 unit tests passed for the direct-link change.
The retained regression test checks the local URL, new-tab attributes and
collapsed-sidebar accessibility. Earlier proxy-based browser checks are historical
and do not validate this revised navigation. Real backend loading and deployed-tier
acceptance remain NOT RUN; Figma comparison remains BLOCKED.

# Figma-to-frontend verification map

This map records required coverage, not a passing verdict. File key:
`GRMUjXZMnGKCopFpyVbrLv`. Use node IDs, not frame names alone: names repeat.
Read current source through Figma MCP before design-dependent work. Component
sources and page instances both matter; inspect overrides and relevant variants.
Paths below are relative to the repository root. These rows cover Browse Models;
other views need their own rows before work can claim design coverage.

| ID | Figma node / state | FE component and data consumer | Required verification | Test / evidence destination | Current coverage gap |
| --- | --- | --- | --- | --- | --- |
| BM-01 | Landing `221:21108`; header `221:21740` | `frontend/src/App.tsx` — Browse; `frontend/src/styles.css` | Title, section placement, spacing, typography, header controls; compare at source viewport 1700×1015, then declared responsive probes | `frontend/e2e/design-review.spec.ts`; run-specific visual comparison | Existing test captures evidence; visual verdict still required |
| BM-02 | Sidebar `221:21125` | App.tsx — BrowseSidebar | Width, colors, active navigation, Global Search text entry, focus/collapse behavior; distinguish unavailable destinations from working navigation | design-review.spec.ts + keyboard/API scenarios | Disabled Global Search is a known requirement gap; no blanket PASS |
| BM-03 | Source `447:9767` / Frame 427319745; default `447:9766`, expanded `447:9768`, selected `459:10465`; instance `447:9789` | App.tsx — Browse model picker; `frontend/src/api/client.ts` — available_models | Default copy; expanded full names from API; selected abbreviations; two-selection limit; clear; Escape/outside dismissal; row/control geometry, border and typography | `frontend/src/App.test.tsx`, `frontend/e2e/model-search.spec.ts`; compare all three visual states | Behavior tests exist; they do not establish complete visual parity |
| BM-04 | Source `215:20211` / Frame 427319736; model/current `215:20213`; example page instance `470:19675` | App.tsx — ModelCard; client.ts — Card/deriveCatalog; styles.css | Short-name title, full-name description, resource link, current badge and version on one row, date policy, counters, View Details; dimensions, spacing, colors and fonts | App.test.tsx + design-review.spec.ts need explicit card assertions; run-specific expected/actual comparison | Corrected 2026-12-01: full-name binding, badge/version layout and styling; scoped self-check evidence below |
| BM-05 | Frame 427319736 non-current `505:14917` | App.tsx — ModelCard and all-version listing | Non-current variant compared separately; badge absent; version, name, metadata and actions correctly placed; no sample Figma values hardcoded | design-review.spec.ts needs variant-specific coverage | Current/non-current MCP renders inspected and scoped corrections verified; see evidence below |
| BM-06 | Toggle/count `439:9586`; header instance context `221:21740` | App.tsx — Browse version controls; client.ts — counts | Default distinct-model count; all-version mode retains primary count and adds secondary version count per requirement; data and layout checked separately | App.test.tsx + `frontend/e2e/browse-models.spec.ts`; visual comparison | Primary model count retained with secondary version count; all-version reference still needs separate design coverage |

Frame 427319736 also contains Term, Value Set, node, property and CDE variants.
They are not automatically in Browse Models scope. When those views are assigned,
add separate rows with exact node IDs, consumers and checks; do not silently
include or omit them in a design-complete claim.

## Per-run result format

Record results in the task's OUTPUT_DIR as `design-verification.md`. Do not
replace this map with a run report or copy previous PASS results into a new run.

| Map ID / variant | MCP observation date and exact node | FE revision / working-tree identity, URL, viewport and data source | Expected design / data behavior | Actual result | Functional status | Visual status | Evidence / finding / owner |
| --- | --- | --- | --- | --- | --- | --- | --- |

Use PASS, FAIL, BLOCKED, NOT RUN or NOT APPLICABLE with an explanation. A visual
PASS needs an actual rendered-state comparison and a written finding/disposition;
a screenshot capture, build success or DOM visibility assertion is insufficient.
Record API field gaps and authorized deviations explicitly. Do not treat sample
counts, version strings or dates as production requirements. Same-context review
is a self-check; it cannot satisfy an independent-review requirement.

Scoped correction evidence: [2026-12-01 card verification](../../verification/DATATEAM-801/evidence/20261201-design-card-correction/design-verification.md). This does not close remaining rows or independent review.

Machine-readable whole-row and acceptance status:
[verification-status.json](verification-status.json). CI checks its IDs against
this table and the spec, task assignments, evidence paths and source hashes.
Scoped historical self-checks remain partial; none imply a whole-row PASS.

Additional scoped rows for the 2026-12-08 pagination / All Results request:
[PAG-01 and PAG-02](../2026-12-08/pagination.md). Existing BM rows and historical verdicts remain unchanged.

BM-02 sidebar follow-up: [2026-12-08 NAV-01 update](../2026-12-08/sidebar.md)
records the expanded/collapsed source variants and the user-authorized disabled API Documentation item.

2026-12-08 current-card refresh: component `215:20213` and inspected page instance `470:19422`, historical `505:14917`. Badge/color/layout findings and verification: [changes.md](changes.md). Existing whole-row gaps remain open.

## Latest color check — 2026-12-09

BM-02/BM-04: live MCP context and renders for sidebar instance 221:21125 and
current model source 215:20213 show Explore #37485d at 50% opacity and MODEL
#6f88ee. FE Explore previously used opaque #526c87; corrected to the inspected
source. MODEL already matches. These are source-confirmed colors, not accessibility
approval: axe flags insufficient text contrast. Preserve those failures rather
than disable the rule. Existing baseline facts and historical reports are retained.

User clarification: retain exact latest Figma colors. Explore remains #37485d at 50% opacity and MODEL remains #6f88ee. Contrast failures remain open; no accessibility exception is applied.

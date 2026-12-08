# Browse Models design reconciliation — 2026-12-08

Previous reference retained under ../2026-12-01/. Current source facts are in baseline.json; README now points to this directory. Figma modification/version time was not supplied.

- Old JSON omitted card badge facts; the December 1 report and CSS used gray #ccc, #414547 text, 17px. Current component 215:20213 and page instance 470:19422 both specify #accff3, #2b3037, Datatype 16px, 69×25px. Updated CSS and existing visual expectation.
- Current version text #96999c → #ccc. Historical version stays #96999c with no badge and #2b3037 card.
- Active sort background #272d35 → #2b3037.
- Desktop content inset 90 → 79px, top inset 30 → 20px, toolbar/count alignment and vertical spacing reconciled with current page layout.
- Fixed 34px final grid track caused metadata/statistics overlap when rows wrapped. Use content-sized rows and wrap footer at intermediate widths.
- Integrated earlier observed sidebar width/menu and pagination/All Results facts into active JSON instead of leaving them solely in side notes.

Verification: lint, 38 tests, TypeScript/build PASS. Live browser measured badge background rgb(172,207,243), text rgb(43,48,55), 16px; historical background rgb(43,48,55), zero badges. Inspected desktop render at 1700×1163 against MCP full-page and card renders. At 800px and 390px, metadata bottom <= statistics top; mobile no horizontal overflow. Self-check only; no claim of full application parity. API dates/resources absent from synthetic data remain absent. Existing source reports and snapshots were not rewritten to claim fresh passes.

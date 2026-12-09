# Sidebar update — observed 2026-12-08

Figma file GRMUjXZMnGKCopFpyVbrLv; instance 221:21125; expanded source 211:19229; collapsed source 211:19360. Modification/version time unknown.

Reported changes from saved 2026-12-01 baseline: expanded panel width 247 → 269px; API Documentation added between Compare Models and Global Search. Newly inspected collapsed source: 85px panel, compact 38×17 logo, 17×30 expand arrow, five icon rows. A 3px page divider is additional to panel widths. Existing 68px menu row heights, blue panel and active Browse palette remain.

| Map ID | Source | Consumer | Acceptance |
| --- | --- | --- | --- |
| NAV-01 (BM-02 scoped update) | 221:21125 / 211:19229 expanded; 211:19360 collapsed; API item 625:15968 / 626:16075 | frontend/src/App.tsx BrowseSidebar; frontend/src/styles.css; public/assets/mdb | Expanded panel 269px + divider; collapsed 85px + divider; correct compact logo and icon-only navigation; API Documentation present and disabled per explicit user reply; mobile menu and detail sidebar retained. |

Verification: lint, 38 unit tests, TypeScript/build passed. Live localhost:25173 with synthetic MSW data: panel totals measured 272px and 88px; expanded and collapsed renders compared against MCP context/screenshots. Four new downloaded SVG assets have their original intrinsic dimensions; all visible icons loaded. API icon retains Figma rotation. 390×844 mobile menu, collapse/expand and detail-to-browse navigation checked. API Documentation has aria-disabled=true and no link/click handler. Self-check of this slice only; existing unavailable search/compare behavior and overall page design parity are not closed.

Previous baseline is retained; this document supplements the active map rather than rewriting historical evidence. No screen SVGs or duplicate comparison images saved.

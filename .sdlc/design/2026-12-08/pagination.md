# Pagination addition — observed 2026-12-08

Supplement to the 2026-12-01 baseline; previous facts are preserved. Figma modification time/version unknown.
File: GRMUjXZMnGKCopFpyVbrLv. These pagination and All Results facts were not captured in the previous baseline, so no design-change date is inferred.

| ID | Source / page instance | Consumer | Acceptance and check |
| --- | --- | --- | --- |
| PAG-01 | Landing `221:21108`; result row `575:17134`; pagination frame `577:15002` | frontend/src/components/ResultsPagination.tsx; frontend/src/App.tsx; frontend/src/api/client.ts; frontend/src/styles.css | Count on left, pagination on right above cards; 40px controls; 15px group gaps; 14px Inter; 12/24/48/96/All; page input; first/previous/next/last; bounds, URL restoration, responsive wrapping. App.test.tsx and client.test.ts, live browser comparison. |
| PAG-02 | All Results instance `608:15990` | frontend/src/App.tsx; frontend/src/styles.css | After Release Date; white 40px-high button, 5px radius, #ccc border, Inter semibold 17px. Live browser comparison and filter-reset test. |

Behavior assumption disclosed to user: All Results clears model/text filters and resets page, preserving version selection, sort and page size. Cards per page → All displays all matching results on one page. No prototype action contract was returned for All Results.

New runtime icons are downloaded Figma assets; no reference SVG screens or duplicate comparison images are stored.
Scoped self-check: ../../verification/pagination-20261208/design-verification.md. This addition does not close existing whole-page design gaps or constitute independent review.

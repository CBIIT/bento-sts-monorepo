# Browse Models UI assignment

Use the [shared UI role](../roles/ui.md) with the [task plan](../../tasks/DATATEAM-801/plan.md). Select composition or navigation integration separately according to the available inputs.

## Feature details

- Compose the heading, model cards, version toggle, two count displays, and agreed sort/filter controls.
- Map current Figma MCP context to NCIDS/USWDS components.
- Use a Global Search text input in the sidebar; the header has a model selector, not a standalone text-search field.
- Keep selected model/version identity in detail navigation.
- Verify keyboard/focus, loading/empty/error states, long names, missing dates, and responsive layout.

Cards and controls can proceed with their own resolved inputs. Search, detail, and comparison destinations have separate integration checks; unavailable destinations do not count as working navigation.

## Current baseline — 2026-12-01

Use [the current design reference](../../design/2026-12-01/design.md), node221:21108.
Header text search is absent; the sidebar input reads "Search all of MDB-STS".
Global Search must search entities beyond default cards. Search Terms and Compare
Models require actual destinations; coming-soon labels do not satisfy acceptance.
The selector's two-model copy does not cap the initial model listing. The user requested the two-selection control from Frame 427319745; apply
the current design reference and its change-check procedure. Do not implement the earlier draft search query
as an approved contract. Keep documentation updates separate from product execution.

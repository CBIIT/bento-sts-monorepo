# Browse Models design reference — 2026-12-01

This date records the inspection, not an asserted Figma publication/version date.
Use [reference.json](reference.json) for file and node references. Read current
Figma context through MCP before implementation; do not export complete SVG screens.
The prior 2026-11-12 manifest remains historical provenance.

## Observed through Figma MCP

- Root `221:21108`: Model Browser - Landing Page - Current Only, 1700 by 1015.
- Header `221:21740`: Browse Models title, model selector, all-version toggle and
  current-model count. There is no standalone header text-search field.
- Selector `447:9789`: "Select your model(s), up to two maximum".
- Toggle/count `439:9586`: "Include all versions. Default shows current." and
  "8 Current models". Eight is example design data, never a runtime constant.
- Sidebar `221:21125`: Browse Models, Search Terms, Compare Models, Global Search,
  and a search-shaped control labeled "Search all of MDB-STS".
- Sidebar and header design-context renders use a light blue palette. Do not use
  the older dark SVG snapshots as the current visual authority.

## Requirement reconciliation

The user's updated requirement explicitly calls for a Global Search text entry
box in the sidebar. Implement it as an accessible text input; generated reference
code representing its shape as a button does not override the written behavior.
The header uses model selection, not a duplicate Global Search or Find models box.
This resolves the supplied "Should not have search bar?" note against the design.

The selector's two-model maximum is observed design copy. DATATEAM-801 still
requires all models by default and an all-versions option. Do not cap the initial
listing at two cards. The user subsequently requested this selector implementation: explicit filtering
is capped at two; clearing restores all models. Comparison behavior remains outside
this selector change.

Prototype navigation was not exercised. Global Search result semantics and actual
Search Terms/Compare Models destinations are not established by this inspection.

## Model selector component

The source is `447:9767`, Frame 427319745: default `447:9766`, expanded
`447:9768`, selected `459:10465`. The page instance remains `447:9789`.
The expanded component contains model rows without a search field, checkboxes,
or extra action buttons. Selected abbreviations and a close icon replace the
placeholder. The expanded list uses full model names, while the closed selected control uses
abbreviations. MDB currently has no full-name field; `backend/src/bento_sts/model_names.py`
supplies the API full_name fallback using names verified in this component and official model/program sources; see
[model-labels.md](model-labels.md). Unmapped models retain their API
identifier rather than an invented expansion. The implementation caps explicit selection
at two, and clears selection back to the complete default listing.
See [baseline.json](baseline.json) and the [change-check procedure](../README.md).

# Figma change checks

The active reference is [2026-12-01/reference.json](2026-12-01/reference.json).
Its [baseline.json](2026-12-01/baseline.json) stores only inspected, stable facts.
The directory date is the observation date, not a Figma modification date.

Before design-dependent planning, frontend changes, or visual QA:

1. Read the active reference and baseline, then retrieve the relevant nodes through Figma MCP, including component variants and the actual page instance.
2. Compare text, controls, variants, dimensions, typography, colors and layout with the saved facts. Ignore sample data, temporary asset URLs, generated-code formatting and canvas placement.
3. Tell the user what changed (previous value → current value), affected frontend components and scope implications before implementation. Report unchanged only for facts actually checked. Missing access or deleted nodes means verification is blocked, not unchanged. Newly inspected facts have no previous baseline.
4. Keep source changes distinct from existing FE mismatches. A source baseline does not prove implementation matches. Apply changes within authorized scope; explain unresolved behavior or scope conflicts.
5. Preserve the previous baseline until the comparison has been reported. When adopting a changed design, create a new observation-date directory (or a time suffix for another adoption that day), store only the revised reference and minimal facts, and update this active pointer. Record a short old/new change list in that directory. Do not save SVG screens, screenshots, full node trees, generated reference code or temporary asset URLs as the design baseline.

Keep Figma version/modification time null unless explicitly returned by the source.
Checks run when relevant work starts or the user requests a check. This is not
background monitoring or a scheduled notification service. Backend-only work does
not require a Figma check.

## Mandatory spec-driven design checkpoints

Use the active [component map](2026-12-01/component-map.md). This applies to
visual work regardless of ticket number. Backend-only changes need a consumer
impact check when they change fields used by mapped UI components.

1. **Spec / readiness:** use Figma MCP to inspect each in-scope component source,
   page instance and relevant variant. Add map rows connecting exact nodes to FE
   consumers, acceptance criteria and planned checks. Translate visible design
   details into explicit expected results; do not infer them from existing code.
   Record unresolved interactions and missing API fields. No matching row means
   the affected design-dependent slice is not ready; other ready work can proceed.
2. **Tasks / implementation:** include map IDs in task rows and handoffs. Read the
   relevant map rows before editing. Compare current MCP context with the saved
   baseline and report changes. A changed API field must be traced to every mapped
   consumer (for example full_name in both the selector and the model card).
3. **Verification:** render each relevant state with identified data and viewport;
   compare it against the exact source/instance through MCP. Check content/data,
   layout, typography, colors, spacing, icons, controls and interactions. Record
   expected/actual results separately for functional and visual checks using the
   component-map result format. Capture-only tests are evidence collection.
4. **Review / completion:** audit coverage against selected map IDs, inspect actual
   comparison evidence, and rerun affected checks after corrections. Missing MCP
   access or required comparisons remain BLOCKED/NOT RUN. Known mismatches remain
   FAIL. Do not claim design completion until all required selected rows pass or
   have explicitly authorized deviations with reasons. Never promote a functional
   test PASS into a visual PASS. Keep independent review distinct from self-check.

Minimal references and the component map stay under the observation-date design
folder. Runtime screenshots belong only in QA evidence, not the design baseline.
When adopting a newer design, carry the map forward and update this active link.

## Automated traceability and completion checks

Run from the repository root:

```sh
python -m unittest discover -s qa/design-traceability -p 'test_*.py'
python qa/design-traceability/check.py
python qa/design-traceability/check.py --require-complete
```

The index is `.sdlc/design/2026-12-01/verification-status.json`. It links every
active map row and all 17 local spec acceptance criteria to task assignments,
consumers/check destinations and recorded results. Missing rows, invalid paths,
changed requirement content, stale evidence hashes and partial evidence promoted
to full PASS fail integrity validation. Update the index after actual verification;
do not alter historical reports to manufacture a pass.

The separate `design-completion` CI job additionally requires all indexed criteria
and both functional/visual statuses for all six map rows to pass, with independent
review on the same source snapshot. It intentionally fails while required work is
BLOCKED or NOT RUN. This full-feature signal does not prevent unrelated slices
from progressing. Integrity success alone is not feature or design completion.

CI checks evidence structure and freshness; it cannot perform Figma comparison
or prove reviewer independence. Reviewers still inspect actual comparisons and
execution results. Configure repository branch protection separately if this
status must block merges; adding a workflow alone does not change remote rules.
Existing evidence files referenced by the index must be included when publishing.

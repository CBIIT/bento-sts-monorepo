# Project instructions

When the user supplies `TASK_PLAN: <path>` as an execution request, follow
[the coordinator](.sdlc/prompts/coordinator.md). A TASK_PLAN-only request defaults
to `MODE: implement` and the complete feature in that plan, including verification.
Explicit user mode/scope overrides these defaults. A quoted example, question,
or request to edit workflow documents does not start feature implementation.
Use the coordinator's specialist subagents and independent critic when available;
parallel work requires disjoint file and mutable-resource ownership.

Keep verification run artifacts local. Do not stage or commit `.sdlc/verification/`
or generated verification reports, logs, screenshots and traces, even when a
later request authorizes committing implementation changes. Preserve existing
tracked artifacts; do not delete or untrack them without an explicit request.

For design-dependent planning, frontend changes, or visual QA, follow
[the Figma change-check procedure](.sdlc/design/README.md). Read the active saved
baseline, re-query the relevant nodes through Figma MCP, and notify the user of
observed changes before implementation. Never silently replace the comparison
baseline or claim that unavailable nodes are unchanged.

Spec-driven visual work must use Figma MCP at spec/readiness, implementation and
verification checkpoints. Follow the active component map linked by the design
procedure: exact Figma node/variant → FE component/data consumer → acceptance
check → actual evidence. Read affected rows before editing; update them when scope
changes. Check every affected consumer after API changes. A missing map row or
required visual comparison prevents design-complete claims for that slice.
Functional tests and screenshot capture alone never establish visual parity.

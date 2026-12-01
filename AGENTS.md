# Project instructions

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

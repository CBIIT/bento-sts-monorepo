# Browse Models design

## Source

Use [reference.json](reference.json) for Figma nodes and [baseline.json](baseline.json)
for observed design facts (inspection date: 2026-12-01). Before implementation,
inspect current Figma context through MCP using the [design checkpoints](../README.md).
Use the [component map](component-map.md) for acceptance criteria and verification.

## Required UI and behavior

- Use the current light blue sidebar/header design.
- Header: Browse Models title, model selector, all-versions toggle and dynamic
  model count. No header text-search field; never hardcode the example count of eight.
- Sidebar: Browse Models, Search Terms, Compare Models and Global Search, with an
  accessible text input labeled "Search all of MDB-STS".
- Initially show all models at their current versions. The all-versions toggle
  includes other versions. Explicit model selection allows up to two models;
  clearing selection restores all models.
- Selector placeholder: "Select your model(s), up to two maximum". Expanded rows
  show full model names without a search field, checkboxes or extra action buttons.
  Selected values show abbreviations and a close icon. Use verified
  [model labels](model-labels.md); retain the API identifier for unmapped models.

## Unresolved scope

Global Search result behavior and Search Terms/Compare Models destinations are
not established by this design inspection. Comparison behavior is outside the
selector change.

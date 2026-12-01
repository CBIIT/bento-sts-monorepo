# Browse Models task plan

Requested mode: plan. Source issue: [DATATEAM-801](https://tracker.nci.nih.gov/browse/DATATEAM-801).

Objective: define and deliver the Browse Models landing page using the existing STS backend and the agreed frontend stack. Use the [coordinator](../../prompts/coordinator.md) and [shared workflow](../workflow.md); select individual task rows according to the request and available inputs.

## Work context

| Input | Location |
| --- | --- |
| Spec | [Browse Models specification](../../specs/DATATEAM-801/spec.md) |
| Contract | [Model cards API proposal](../../specs/DATATEAM-801/api-contract.md) |
| Architecture | [Shared architecture](../../context/architecture.md) |
| Design | [Current Figma reference](../../design/2026-12-01/design.md) |
| Scope | [File manifest](file-manifest.md) |
| Checks | [Verification plan](verification-plan.md) |
| Baseline | [Observed baseline](../../verification/DATATEAM-801/baseline.md) |
| Output directory | `.sdlc/verification/DATATEAM-801/` |

## Previous implementation task selection

Rows are work units, not a mandatory sequence. Required inputs may already exist; use them without rerunning an upstream role. Resolve only the decisions affecting the selected row.

| Task | Owner | Required inputs | Output and checks | Current state |
| --- | --- | --- | --- | --- |
| Source and data discovery | Coordinator/data owner | Existing backend, model metadata access | Resolve identity, latest policy, count/statistic definitions and freshness (D-01/02/03/04/09) | Source inspection complete; live data open |
| Design intake | Design/UI owner | Figma access | SVG/node evidence, component mapping, search/control decisions (D-05/08) | All 41 section items saved as individual SVGs; component mapping and interaction decisions open |
| Frontend foundation | Repository/UI owner | Source/branch decision (D-07) | Reproducible frontend, package commands, assigned file scope | Source decision open |
| Catalog service | Backend service | Agreed identity/version/aggregate contract and data representation | Tested model-card service; focused and real Neo4j checks | Contract open |
| HTTP interface | API | Frozen request/response schema and service interface | Router/OpenAPI; HTTP tests; real service integration when available | Contract open |
| UI data integration | UI data | Frontend foundation and published response schema | Generated types, transport/hooks, focused tests/typecheck | Inputs open |
| Browse Models composition | UI | Relevant design decisions and UI-data interface | Accessible page/card/controls; component tests/build | Inputs open |
| Search and navigation integration | API/UI owners | Agreed search capability and destination routes (D-06) | Real submit/navigation behavior and relevant scenarios | Destinations open |
| Independent review | Critic | Selected diff/artifacts and acceptance criteria | Scope/correctness findings; evidence assessment | Run when requested |
| Local E2E QA | QA | Running local UI/API/test DB and selected scenarios | Actual scenario results, traces, accessibility checks | Environment not prepared |

For example, card layout work does not wait for a comparison engine if the agreed layout inputs are ready. Navigation to comparison remains an open integration check. HTTP unit tests may use a published service stub; the real integration gate still waits for the actual service. Search decisions do not block unrelated catalog query work.

## Role assignments

These files add Browse Models details to reusable role prompts:

- [Backend service](../../prompts/DATATEAM-801/backend-service.md)
- [API](../../prompts/DATATEAM-801/api.md)
- [UI data](../../prompts/DATATEAM-801/ui-data.md)
- [UI](../../prompts/DATATEAM-801/ui.md)
- [Critic](../../prompts/DATATEAM-801/critic.md)
- [E2E QA](../../prompts/DATATEAM-801/e2e-qa.md)

Issue references in the spec identify requirement sources. They do not impose ticket execution order or require another issue to be closed before this work can run.

## Previous selection: existing API migration

Scope authority: user request on 2026-11-17 to revise the requirement. This document update does not authorize starting code changes in this turn. Previous task statuses describe the prior model-cards implementation, not completion of this migration.

| Work | Owner | Required output | Status |
| --- | --- | --- | --- |
| Revise spec and contract | Coordinator | AC-14/15/16 and opt-in existing-list contract | Documented |
| Capture legacy baseline and consumer inventory | API/integration | Default response/order/paging/error baseline and model-cards references | Pending |
| Extend existing list | Backend/API | `/v2/models/?include_counts=true`; batched accurate counts; default compatibility | Pending |
| Migrate frontend adapter | UI data | Full-inventory client derivation and regenerated types | Pending |
| Migrate consumers and remove redundant route | API/integration | QA/CI/client migration and verified endpoint retirement | Pending |
| Revalidate and review | QA/Critic | Compatibility, real DB/HTTP, browser flows and independent review | Not run |

No new graph, PDF, term search or comparison work is introduced by this migration.

## Current selection: requirement refresh (2026-12-01)

Documentation only. Requirement source: updated text supplied by the user.
Figma source: file GRMUjXZMnGKCopFpyVbrLv, node221:21108; header/sidebar inspected
through MCP. No product code, API, database or running service changes in this task.

| Work | Required output | Status |
| --- | --- | --- |
| Reconcile search placement | Header selector; Global Search input only in sidebar | Documented from MCP design context |
| Preserve counts and current/all behavior | Distinct models and optional model/version totals | Updated acceptance baseline |
| Specify Global Search integration | Entity/version scope, query semantics, result contract and destination | Open; earlier query example remains a proposal |
| Define other navigation destinations | Working Search Terms and Compare Models routes | Open; coming-soon labels insufficient |
| Reconcile DATATEAM-803 controls | Two-model selector meaning and supported sort/filter details | Open; default listing still contains all models |
| Implement and verify | Source baseline, focused tests, real API/DB/browser and design checks | Not run for this revision |

Select implementation rows by available contracts rather than ticket closure order.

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

## Current selection: design traceability enforcement (2026-12-01)

Supersedes the documentation-only selection above for this request. Scope: task
mapping, machine-readable evidence index and CI checks. Product UI/API behavior
and the saved Figma baseline are unchanged. Historical task states above are not
current completion verdicts.

| Task | Map IDs | Owner | Acceptance / evidence | State |
| --- | --- | --- | --- | --- |
| Page composition | BM-01 | UI / QA | Full source-viewport and responsive comparison | NOT RUN for complete scope |
| Sidebar integration | BM-02 | API / UI / QA | Working search/navigation and visual comparison | BLOCKED: missing destinations/search |
| Selector variants | BM-03 | UI / QA | Default, expanded and selected states; full-name binding | Full visual comparison NOT RUN |
| Current cards | BM-04 | UI data / UI / QA | Card data and source/instance comparison | Partial self-check only |
| Historical cards | BM-05 | UI data / UI / QA | Non-current variant data and comparison | Partial self-check only |
| Version counts | BM-06 | UI data / UI / QA | Both count modes and exact all-version reference | Full visual comparison NOT RUN |
| API consumer impact | BM-03, BM-04, BM-05, BM-06 | API / UI data | Recheck every mapped consumer of changed fields | Required on each affected API change |
| Independent review | BM-01, BM-02, BM-03, BM-04, BM-05, BM-06 | Critic | Review complete comparisons on the same source snapshot | NOT RUN |
| Evidence enforcement | BM-01, BM-02, BM-03, BM-04, BM-05, BM-06 | QA / CI | Evidence integrity passes; completion rejects unfinished rows | See verification commands below |

Canonical whole-row status: [verification-status.json](../../design/2026-12-01/verification-status.json).
Each ID resolves to exact nodes, consumers and acceptance checks in the
[component map](../../design/2026-12-01/component-map.md). A partial self-check is
not a whole-row PASS. Future handoffs must update the index and retain the
run-specific written report and artifacts.

## Requirement-to-task assignments

All 17 acceptance criteria in the local spec are indexed below (AC-13 is not
present in the spec). Test paths are planned checks, not proof of execution.
The machine-readable index records expected behavior, owner, test destinations,
actual findings and completion status. Backend/data-only requirements need no
invented Figma node. Existing historical successes are not blanket acceptance.

| Requirement | Task / owner | Design map IDs | Completion evidence |
| --- | --- | --- | --- |
| AC-01 | The landing view is titled Browse Models and presents a card-based model listing. / UI / QA | BM-01 | NOT RUN; see evidence index |
| AC-02 | Initial loading resolves to one current-version card per model. / UI / QA | BM-04 | NOT RUN; see evidence index |
| AC-03 | The primary count represents distinct models, independent of how many versions are displayed. / UI / QA | BM-06 | NOT RUN; see evidence index |
| AC-04 | Including older versions shows eligible model/version cards and the secondary model/version count; returning to current-only mode hides the secondary count. / UI / QA | BM-05, BM-06 | NOT RUN; see evidence index |
| AC-05 | The default ordering is short model name ascending, then version descending. / UI / QA | BM-01 | NOT RUN; see evidence index |
| AC-06 | Model inclusion/exclusion and supported sort selections are reversible and update results consistently. / UI / QA | BM-03 | NOT RUN; see evidence index |
| AC-07 | The left vertical sidebar contains a Global Search text entry box ("Search all of MDB-STS") that searches model entities beyond the default displayed model cards. A card-name filter is not a substitute. / UI / QA | BM-02 | BLOCKED; see evidence index |
| AC-08 | Search Terms and Compare Models navigation opens their actual agreed views. Coming-soon labels do not satisfy this criterion. / UI / QA | BM-02 | BLOCKED; see evidence index |
| AC-09 | Cards show the agreed descriptors; View Details preserves the selected model and version. / UI / QA | BM-04, BM-05 | NOT RUN; see evidence index |
| AC-10 | Loading, empty, and error states are distinguishable; failures are not rendered as zero models. / UI / QA | Not applicable to data/service checks | NOT RUN; see evidence index |
| AC-11 | Controls have accessible names, keyboard operation, visible focus, and understandable state/error announcements. / UI / QA | BM-01, BM-02, BM-03 | NOT RUN; see evidence index |
| AC-12 | Existing STS endpoint behavior remains compatible. / API / QA | Not applicable to data/service checks | NOT RUN; see evidence index |
| AC-14 | Default `/v2/models/` consumers receive the unchanged contract; opting in adds accurate model/version statistics without per-model query fan-out. / API / QA | Not applicable to data/service checks | NOT RUN; see evidence index |
| AC-15 | Client derivation over the full inventory preserves current selection, model filtering/sorting, totals, paging and URL/detail behavior. It does not require retaining a standalone header search input. / UI / QA | BM-03, BM-04, BM-05, BM-06 | NOT RUN; see evidence index |
| AC-16 | Audit and migrate consumers before removing `/v2/model-cards`; publish regenerated types and fresh compatibility, integration and browser evidence. / API / QA | Not applicable to data/service checks | NOT RUN; see evidence index |
| AC-17 | No standalone text-search bar in the header; retain the Figma model selector, title, counts and all-version option. Global Search text entry is in the left sidebar. / UI / QA | BM-01, BM-02, BM-03, BM-06 | NOT RUN; see evidence index |
| AC-18 | A Global Search acceptance fixture must include an entity outside the default visible cards and verify it can be found. Define the searchable entity types, version scope and matching rules before implementation. / UI / QA | BM-02 | BLOCKED; see evidence index |

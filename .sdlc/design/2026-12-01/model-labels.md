# Model display-name provenance

Checked 2026-12-01. These are presentation labels, not replacement API identities.
Expanded selector rows show full names; selected values keep model IDs.

| IDs | Source |
| --- | --- |
| C3DC, GDC, ICDC, PSDC | [Figma expanded selector](https://www.figma.com/design/GRMUjXZMnGKCopFpyVbrLv/MDB-design?node-id=447-9768) |
| CCDI | [Model README](https://github.com/CBIIT/ccdi-model/blob/main/README.md) |
| CCDI-DCC | [Model repository](https://github.com/CBIIT/ccdi-dcc-model) |
| CDS | [Model repository](https://github.com/CBIIT/cds-model) |
| CRDC | [NCI CRDC](https://datacommons.cancer.gov/about) |
| CTDC | [Model repository](https://github.com/CBIIT/ctdc-model) |
| HTAN | [NCI HTAN](https://www.cancer.gov/about-nci/organization/dcb/research-programs/htan) |
| PDC | [Model repository](https://github.com/CBIIT/pdc-model) |
| SDM | [CRDC Submission Model README](https://github.com/CBIIT/crdc-submission-model/blob/main/README.md); identity supplied by the user and explicitly confirmed in README |
| mCODE | [HL7 implementation guide](https://www.hl7.org/fhir/us/mcode/2023May/terminology.html) |

MCP inspection of all model property keys found only nanoid, is_latest_version,
version, name, handle and repository. Model nodes had no adjacent metadata nodes.
API name and handle contain the same identifiers. The BE registry in `backend/src/bento_sts/model_names.py` supplies verified
fallback names through `/v2/models/` full_name; stored full_name takes precedence.
FE has no registry and consumes the API response.

Full names for TEST, CRDCSearch and CRDCSubmission remain unverified. Keep
these identifiers as fallback labels. A generic test-model example does not prove
the identity of this database's TEST model. Repository links for CRDCSearch and
CRDCSubmission point to the same source; this does not establish distinct full names.
No records are excluded because their full name is unavailable.

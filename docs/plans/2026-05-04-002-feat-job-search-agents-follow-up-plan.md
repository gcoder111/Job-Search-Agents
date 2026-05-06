---
title: Job Search Agents Follow-Up Execution Plan
type: feat
status: proposed
date: 2026-05-04
created_at: 2026-05-04 11:11:17 -05:00
origin: docs/solutions/workflow-issues/job-search-agents-portal-coverage-quality-gates-2026-05-04.md
---

# Job Search Agents Follow-Up Execution Plan

Created: 2026-05-04 11:11:17 -05:00

## Objective
Improve trust in the next batch run by fixing quality gates before broadening source coverage.

## Current Snapshot
- The May 4 pilot used the staged fallback requested by the user: option 1 first, then option 2 only after 2 of the 5 target URLs were still unsatisfactory.
- Final output was 21 pilot sources, 3 selected jobs, 5 `success` source statuses, 2 `no-results`, and 14 `blocked`.
- Coverage improved on `magneto365.com`, but quality still needs correction.
- One selected Magneto vacancy is `Hace 12 dias`, which violates the intended recency window.
- One selected Computrabajo vacancy is a weak-fit SST and salud role despite matching `riesgo`.
- The largest remaining coverage gap is still the ATS/company-page set, not the public boards.

## Scope
- Fix recency enforcement and target-profile drift in current adapters and scoring.
- Add the first real ATS/company-page extraction pass for the blocked pilot companies.
- Keep the workflow read-only and evidence-driven.

## Out of Scope
- Automating job applications.
- Expanding beyond the existing pilot source set.
- Adding notifications or delivery channels.

## U1. Enforce mandatory recency gating across all adapter outputs
Goal: Ensure no job older than the intended 0-2 day window can survive into `selectedJobs`.

Files:
- `job-search-agents/app/services/filter-jobs.service.js`
- `job-search-agents/app/utils/normalize-date.js`
- `job-search-agents/tests/filter-jobs.service.test.js`
- `job-search-agents/tests/orchestrate-search.integration.test.js`

Approach:
- Apply the same recency rule to cached authenticated evidence and live public-board evidence.
- Add fixtures for `Hace 4 dias`, `Hace 12 dias`, `Hace 1 mes`, and equivalent variants.
- Reject stale matches before scoring and report generation.

Verification:
- A fixture set containing stale listings is always excluded from `selectedJobs`.
- A real rerun cannot select the current Magneto `Hace 12 dias` listing.

## U2. Reduce false positives for SST, salud, ARL, and seguridad roles
Goal: Keep "riesgo" matching aligned to the target compliance-risk profile instead of broad sector vocabulary.

Files:
- `job-search-agents/app/config/search-profile.js`
- `job-search-agents/app/services/filter-jobs.service.js`
- `job-search-agents/app/services/score-jobs.service.js`
- `job-search-agents/tests/filter-jobs.service.test.js`
- `job-search-agents/tests/score-jobs.service.test.js`

Approach:
- Add negative or exclusion signals for `sst`, `hseq`, `arl`, `salud`, `enfermeria`, `riesgo psicosocial`, and similar sector terms.
- Keep an override path for truly relevant roles that still mention those terms but also match stronger compliance, AML, LAFT, audit, fraud, or governance signals.

Verification:
- The current Computrabajo SST role is discarded or downgraded below report threshold.
- Compliance, AML, LAFT, audit, and fraud roles still survive selection when recent.

## U3. Implement ATS/company-page extraction for the first blocked batch
Goal: Replace the placeholder ATS `blocked` path for the highest-value blocked pilot companies.

Files:
- `job-search-agents/app/adapters/ats-page.adapter.js`
- `job-search-agents/app/services/orchestrate-search.service.js`
- `job-search-agents/tests/orchestrate-search.integration.test.js`

Suggested first batch:
- `Banco AV Villas`
- `Banco Caja Social`
- `Scotiabank Colpatria`
- `Citibank Colombia / Citi`
- `Banco Santander Colombia`

Verification:
- At least 2 of those 5 sources end as `success` or `no-results` instead of `blocked`.
- ATS outcomes are preserved in the run JSON with evidence notes.

## U4. Tighten live public-board parsing for Magneto, Adecco, and Michael Page
Goal: Keep the public-board adapters useful without leaking stale or weak-fit listings.

Files:
- `job-search-agents/app/adapters/generic-board.adapter.js`
- `job-search-agents/app/adapters/browser-search.adapter.js`
- `job-search-agents/tests/browser-search.adapter.test.js`

Approach:
- Refine parsing around title, company, and publication-date boundaries.
- Make the parser prefer the listing card that actually owns the extracted date and metadata.
- Keep live screenshots and JSON artifacts for debugging when a portal changes structure.

Verification:
- Recent and relevant roles stay selectable.
- Stale or mis-bound listings are rejected before report generation.

## U5. Re-run the pilot and compare trust metrics
Goal: Produce a new evidence run that proves both better quality and better coverage.

Artifacts:
- `job-search-agents/data/runs/<run-id>.json`
- `main/job_postings_to_check.md`

Acceptance checks:
- No selected job is older than the 0-2 day window.
- No selected job is an obvious SST or salud false positive unless strongly justified by the target profile.
- The blocked-source count is lower than 14, or the remaining blocked set is explicitly limited to sources not yet attempted.

## Recommended Order
1. U1 recency gating
2. U2 false-positive controls
3. U4 public-board parsing hardening
4. U3 ATS/company-page extraction
5. U5 pilot rerun and evidence review

## Sources
- `docs/plans/2026-04-30-001-feat-job-search-agents-plan.md`
- `docs/solutions/workflow-issues/job-search-agents-portal-coverage-quality-gates-2026-05-04.md`
- `job-search-agents/data/runs/2026-05-04T15-57-01-169Z.json`
- `main/job_postings_to_check.md`

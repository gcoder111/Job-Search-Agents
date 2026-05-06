---
title: Evidence-first portal expansion and quality gates for job search runs
date: 2026-05-04
category: workflow-issues
module: job-search-agents
problem_type: workflow_issue
component: development_workflow
severity: medium
applies_when:
  - A run mixes cached authenticated portals and live public portals
  - Portal coverage increases but result quality is still uneven
  - Public portal parsers can surface stale or weak-fit jobs
symptoms:
  - Pilot coverage improved, but 14 of 21 selected sources still ended as blocked
  - A selected Magneto result passed through with publication date "Hace 12 dias", outside the intended 0-2 day window
  - A selected Computrabajo result matched "riesgo" but drifted toward SST and salud instead of the target compliance-risk profile
root_cause: missing_workflow_step
resolution_type: workflow_improvement
tags:
  - job-search
  - portal-coverage
  - playwright
  - recency-filter
  - false-positive-control
  - ats-adapter
---

# Evidence-first portal expansion and quality gates for job search runs

## Context
On 2026-05-04, the job-search workflow followed a staged execution path: first extend useful output with cache and local parsing for validated authenticated portals, then escalate to live Playwright extraction for public portals only if coverage was still unsatisfactory on at least 2 of the 5 target URLs.

That execution improved coverage, but it also showed that "more sources working" is not the same as "report quality is trustworthy." The final pilot snapshot was 21 selected sources, 3 selected jobs, 5 `success` source statuses, 2 `no-results`, and 14 `blocked`.

## Guidance
Keep the staged fallback strategy because it is practical and stable:

- Start with cached or previously validated evidence for authenticated portals.
- Escalate to live public-board browsing only when the target URL coverage is still insufficient.
- Treat coverage and quality as separate gates.
- Do not treat a new portal integration as complete until recency, profile fit, and blocked-source accounting are all validated in a real run.

For this workflow, the next trustworthy order of work is:

- Fix mandatory recency enforcement before expanding source count again.
- Reduce false positives where "riesgo" belongs to SST, salud, ARL, seguridad fisica, or other weak-fit sectors.
- Implement the ATS/company-page adapter because it is now the largest remaining coverage gap.

## Why This Matters
Without separate quality gates, the report can look better while still leaking stale or off-profile vacancies. That reduces user trust and makes the next manual review slower, because the human has to re-filter jobs the system should have rejected automatically.

The 2026-05-04 run proved both sides of this risk:

- `magneto365.com` was successfully added through live Playwright extraction, but one selected job was still labeled `Hace 12 dias`, which breaks the intended recency rule.
- `co.computrabajo.com` produced strong volume from cached evidence, but one selected role was centered on SST and salud, which shows that keyword matching still needs stronger profile-fit controls.

## When to Apply
- When a new portal is being added through cache reuse or live browsing.
- When source coverage improves but blocked-source volume is still high.
- When the report starts selecting jobs that are old enough or off-profile enough to require manual cleanup.
- When deciding whether to widen the pilot before tightening current filters.

## Examples
This run is the reference example:

- Option 1 recovered useful output from cached authenticated evidence on `LinkedIn`, `Elempleo`, and `Computrabajo`.
- Option 2 added live public extraction for `Magneto365`, `Adecco`, and `Michael Page`.
- `Magneto365` moved from effectively unavailable to `success`, but also exposed a recency leak.
- `Adecco` and `Michael Page` were probed live and correctly ended as `no-results` instead of being left ambiguous.
- The ATS/company-page group stayed `blocked`, which now identifies the next highest-value implementation gap.

The practical rule for the next iteration is simple:

- Do not broaden the source universe again until the current run can reject stale listings and obvious weak-fit sector matches reliably.

## Related
- `docs/plans/2026-04-30-001-feat-job-search-agents-plan.md`
- `docs/plans/2026-05-04-002-feat-job-search-agents-follow-up-plan.md`
- `job-search-agents/data/runs/2026-05-04T15-57-01-169Z.json`
- `main/job_postings_to_check.md`

---
title: Job Search Agents Implementation Plan
type: feat
status: active
date: 2026-04-30
origin: docs/brainstorms/2026-04-30-job-search-agents-requirements.md
---

# Job Search Agents Implementation Plan

## Overview

Build a Windows-friendly batch job that searches an initial pilot set of job sources drawn from `main/URL_empresas.md` plus all sources in `main/URL_plataformas.md`, uses `docs/references/job-search-profile.md` as the source of truth for search terms and profile criteria, filters recent vacancies, assigns priority, and writes a human-readable report every 3 days. The implementation should reuse the useful parts of `_tmp_job_finder` as a reference, but move the feature into a first-class workspace with deterministic filtering, adapter-based source handling, explicit authenticated-session reuse for the already validated portals, and graceful degradation for the remaining blocked or unstable portals.

---

## Problem Frame

The current repo already has source lists and a temporary Node/TypeScript prototype for generic job scraping, but it is not aligned to the actual target profile, does not model blocked sources as first-class outcomes, assumes an always-on cron process rather than a scheduled batch run, and lacks one clear reference document for the search profile itself. Live verification on April 30, 2026 showed that having pages already open in Chrome is not, by itself, a reliable automation strategy for protected portals: `Elempleo` redirected the automated profile run to unauthorized login, `LinkedIn Jobs` loaded as a guest session, `Computrabajo` returned `403 Forbidden`, and `Michael Page` remained publicly searchable. Follow-up validation on May 2, 2026 then proved that explicit persisted browser state does work for part of the platform set: `LinkedIn Jobs` and `Elempleo` succeeded with `storageState`, and `Computrabajo` succeeded with `launchPersistentContext` in headed mode, all confirmed by executing a real post-login search for `riesgo`. The plan therefore needs to preserve the origin document's product behavior while turning that prototype into an implementation that is reliable on a Windows workstation, easy to extend with more sites, auditable when a portal fails, loses auth, or returns no usable matches, and anchored to an editable profile document for search terms and candidate-fit signals. See origin: `docs/brainstorms/2026-04-30-job-search-agents-requirements.md`.

---

## Requirements Trace

- R1. Read and search the user-defined company and platform sources without hardcoding the source universe elsewhere.
- R2. Run as a repeatable process every 3 days rather than requiring continuous manual browsing.
- R3. Prefer native search inputs and filters on each site when available.
- R4. Restrict candidate jobs to vacancies from today, one day ago, or two days ago.
- R5. Filter in on title matches for compliance/risk/due-diligence vocabulary.
- R6. Validate title matches against description-based criteria before keeping them.
- R7. Treat Bogotá/Chía location, 1-4 years experience, engineering/administration background, and hybrid/presential mode as useful signals.
- R8. Discard title matches that have none of the useful description signals.
- R9. Produce low/medium/high priority from weighted matches rather than ad hoc judgment.
- R10. Make the scoring boundaries understandable and stable.
- R11. Deduplicate cross-posted vacancies.
- R12. Preserve enough evidence to explain inclusion and priority decisions.
- R13. Emit a final file with URL, title, publication date, and priority.
- R14. Keep the final artifact human-reviewable without reopening each site.
- R15. Record blocked, captcha-gated, or login-gated sources without failing the whole run.

**Origin actors:** A1 (usuario principal), A2 (agente recolector), A3 (agente evaluador)
**Origin flows:** F1 (búsqueda periódica de vacantes), F2 (revisión humana de resultados)
**Origin acceptance examples:** AE1 (keep a strong compliance match), AE2 (discard title-only match with no useful description signals), AE3 (rank stronger matches higher), AE4 (show URL/title/date/priority in final output)

---

## Scope Boundaries

- This plan covers discovery, filtering, scoring, reporting, and scheduling for the job-search workflow only.
- This plan treats `docs/references/job-search-profile.md` as the human-maintained reference for search terms and profile-fit criteria.
- This plan does not automate job applications, resume tailoring, cover-letter generation, or site form submission.
- This plan does not expand the search beyond the sources already maintained in `main/URL_empresas.md` and `main/URL_plataformas.md`.
- This plan does not introduce salary negotiation, benefits analysis, or national/global location scoring.
- This plan does not require full automation of every portal that is blocked by captcha or login in v1; sources without a validated or stable auth flow are still logged as blocked-source outcomes.

### Pilot Source Scope

- The first implementation and first real execution will use all URLs from `main/URL_plataformas.md`.
- The first implementation and first real execution will use only these 15 URLs selected randomly from `main/URL_empresas.md` with seed `20260430`:
  `https://www.axacolpatria.co/haz-match-con-nosotros`
  `https://www.linkedin.com/company/banco-de-bogota/jobs/`
  `https://trabajaconnosotros.fundaciongruposocial.co/`
  `https://www.careers.jnj.com/`
  `https://jobs.citi.com/location/colombia/27866/3686110/2`
  `https://jobs.gsk.com/`
  `https://www.santander.com.co/pg/empleo.html`
  `https://www.chubb.com/co-es/trabaja-con-nosotros/desarrolla-tu-carrera-en-chubb.html`
  `https://www.pisa.com.mx/reclutamiento`
  `https://www.avvillas.com.co/trabaja-con-nosotros`
  `https://jobs.scotiabank.com/`
  `https://www.baxter.com/careers`
  `https://jobs.takeda.com/`
  `https://www.metlife.com.co/`
  `https://www.fresenius-kabi.com/work-with-us/jobs`

### Deferred to Follow-Up Work

- Notifications by email, Slack, or WhatsApp: separate follow-up once the core report quality is trusted.
- Extending authenticated support beyond the already validated platform set (`LinkedIn`, `Elempleo`, `Computrabajo`): separate follow-up once the v1 baseline is stable.
- Reducing manual assistance for `Computrabajo` by proving an unattended or headless-safe flow: separate follow-up because the current validation depends on `launchPersistentContext` in `headed` mode.
- Automatic source health dashboards or trend analytics across runs: future iteration once enough history exists.
- Expanding the first-pilot company subset to the remaining URLs from `main/URL_empresas.md`: follow-up after the pilot proves stable.

---

## Context & Research

### Relevant Code and Patterns

- `_tmp_job_finder/app/services/scrape-sources.service.ts`: useful reference for source iteration, centralized collection, and structured job objects, but currently too dependent on Firecrawl markdown + LLM parsing.
- `_tmp_job_finder/app/controllers/cron.controller.ts`: useful reference for scheduling intent, but the always-on service model is a poor fit for a Windows workstation that only needs a run every 3 days.
- `_tmp_job_finder/app/services/notification.service.ts`: shows an existing pattern for serializing job results after collection; the new implementation should separate report generation from notification delivery.
- `run-due-diligence-searches.ps1`: useful local pattern for parsing markdown source tables, tolerating per-source failures, and recording machine-readable result summaries.
- Live browser verification on 2026-04-30 with `agent-browser` and local Chrome profile `Profile 4`: `Elempleo` redirected to `.../iniciar-sesion?__error__=Unauthorized`, `LinkedIn Jobs` exposed guest login UI, `Computrabajo` returned `403 Forbidden`, and `Michael Page` exposed public searchable listings.
- Post-login validation on 2026-05-02 captured in `plans/2026-05-02-164658-resultados-exitosos-ingreso-plataformas.md`: `LinkedIn` and `Elempleo` succeeded with `storageState`, `Computrabajo` succeeded with `launchPersistentContext` in `headed` mode, and each portal produced reusable JSON evidence under `job-search-agents/results/`.

### Institutional Learnings

- No `docs/solutions/` directory or prior local learnings were present in this repo during planning, so the plan relies on the current code and source documents rather than institutional writeups.

### External References

- Playwright locator guidance recommends resilient, user-facing locators with built-in auto-waiting and retry behavior, which fits dynamic job portals better than brittle CSS-only selection. Source: `https://playwright.dev/docs/locators`
- Firecrawl's scrape documentation confirms it can return markdown, HTML, JSON, and page-action-assisted extraction, making it a reasonable fallback for sources where a direct browser flow is unnecessary. Source: `https://docs.firecrawl.dev/features/scrape`

---

## Key Technical Decisions

- Use a one-shot batch runner plus Windows Task Scheduler wrapper instead of a long-running Express server with in-process cron.
  Rationale: the user's desired cadence is every 3 days, the workspace is already script-oriented, and scheduled batch execution is more reliable than depending on a process that must stay alive.

- Promote the feature into a dedicated workspace such as `job-search-agents/` rather than continuing to build inside `_tmp_job_finder/`.
  Rationale: `_tmp_job_finder/` is a useful reference but it is clearly temporary, has no tests, and bakes in assumptions about generic tech-job discovery that do not match this domain.

- Treat site access as an adapter problem with capability flags, not as one universal scraper.
  Rationale: company ATS pages, generic boards, and login-gated portals differ too much to remain maintainable behind one scrape loop.

- Do not treat already-open Chrome tabs or manual logins as sufficient proof of reusable automation state.
  Rationale: the failed April 30 checks and the successful May 2 checks together show that reusable access requires explicit per-portal auth-state handling, not informal browser state.

- Include first-class authentication strategy metadata for the validated platforms in v1.
  Rationale: 2026-05-02 execution evidence confirmed that `LinkedIn` and `Elempleo` are reliable with `storageState`, while `Computrabajo` requires `launchPersistentContext` with a dedicated persistent profile and headed verification.

- Make deterministic rules the default for filtering and prioritization, and use AI only as a fallback for extraction normalization or ambiguous descriptions.
  Rationale: title/description criteria are already well specified, and deterministic scoring is cheaper, easier to debug, and easier to trust than LLM-only ranking.

- Treat `docs/references/job-search-profile.md` as the primary business-facing source of truth for keywords, location, experience, education, modality, and recency criteria.
  Rationale: the user wants the search profile to be easy to review and edit without touching code, and centralizing those criteria in one markdown reference reduces drift between the plan, the implementation, and future tuning work.

- Write a human-readable markdown report to `main/job_postings_to_check.md` as the primary deliverable and a normalized JSON sidecar as internal evidence.
  Rationale: the user explicitly wants a dedicated deliverable file for vacancy review, while scoring evidence and blocked-source status still need a richer machine-readable structure than the user-facing file requires.

- Model blocked, captcha, and login failures as source statuses that flow through the run summary.
  Rationale: this directly satisfies R15 and avoids silent source loss or all-or-nothing failures.

---

## Open Questions

### Resolved During Planning

- Output format: use a markdown table in `main/job_postings_to_check.md` for the user-facing artifact, with a JSON sidecar under the new workspace for detailed evidence and debugging.
- Scheduling mechanism: use a PowerShell wrapper plus Windows Task Scheduler rather than an always-on Node process.
- Priority algorithm: use weighted deterministic scoring with separate buckets for title, location, experience, education, modality, and recency signals.
- Search-profile reference: keep the editable search vocabulary and fit criteria in `docs/references/job-search-profile.md`, then load that document into normalized runtime criteria during execution.
- Source strategy: default to browser automation for interactive portals and use Firecrawl only where a source can be harvested more cheaply without losing search fidelity.
- Pilot execution scope: use all URLs from `main/URL_plataformas.md` and only the 15 preselected random URLs from `main/URL_empresas.md` during the first implementation cycle.

### Resolved After 2026-05-02 Validation

- Authenticated platform support in v1 is no longer hypothetical for the validated set: `LinkedIn` and `Elempleo` should use `storageState`, and `Computrabajo` should use `launchPersistentContext` with a dedicated persistent profile.
- The success criterion for a protected portal is not merely "login appears valid"; it is "login remains valid and a real post-login search succeeds."
- Evidence for authenticated portals should be persisted per portal plus in a consolidated JSON artifact under `job-search-agents/results/`, with auth material stored separately under `auth-state/` or `persistent-profiles/` as appropriate.

### Deferred to Implementation

- Exact source-to-adapter mapping for every listed company URL and the remaining public platform URLs (`Magneto`, `Adecco`, `Michael Page`): this should be confirmed during implementation because only `LinkedIn`, `Elempleo`, and `Computrabajo` now have validated post-login search flows.
- Whether `Magneto` and `Adecco` can stay on lighter public extraction paths or need authenticated browser flows: defer until implementation exercises their real search journeys.
- Whether `Computrabajo` can be made stable for unattended scheduled execution without headed/manual-assisted verification: defer because the current evidence proves only the persistent-profile headed path.

---

## Output Structure

    job-search-agents/
      package.json
      tsconfig.json
      .env.example
      app/
        run.ts
        config/
          search-profile.ts
          source-files.ts
          pilot-source-selection.ts
          portal-auth-strategies.ts
        models/
          job.types.ts
          source.types.ts
          run.types.ts
        services/
          load-sources.service.ts
          load-search-profile.service.ts
          auth-state.service.ts
          orchestrate-search.service.ts
          filter-jobs.service.ts
          score-jobs.service.ts
          dedupe-jobs.service.ts
          report-writer.service.ts
          run-state.service.ts
        adapters/
          source-adapter.ts
          generic-board.adapter.ts
          ats-page.adapter.ts
          browser-search.adapter.ts
          firecrawl-extract.adapter.ts
        utils/
          markdown-table.ts
          normalize-text.ts
          normalize-date.ts
      scripts/
        run-job-search.ps1
        install-scheduled-task.ps1
      tests/
        load-sources.service.test.ts
        load-search-profile.service.test.ts
        auth-state.service.test.ts
        filter-jobs.service.test.ts
        score-jobs.service.test.ts
        dedupe-jobs.service.test.ts
        report-writer.service.test.ts
        orchestrate-search.integration.test.ts
      auth-state/
        .gitkeep
      persistent-profiles/
        .gitkeep
      results/
        .gitkeep
      data/
        runs/
          .gitkeep
    docs/
      references/
        job-search-profile.md

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```mermaid
flowchart TB
    A[Source markdown files] --> B[Source loader]
    A2[Search profile markdown] --> B2[Search profile loader]
    B --> C[Adapter selector]
    C --> D[Browser/ATS adapters]
    C --> E[Firecrawl fallback]
    D --> F[Normalized candidate jobs]
    E --> F
    B2 --> G[Filter by title and description]
    F --> G
    G --> H[Deterministic scoring and priority]
    H --> I[Deduplicate]
    I --> J[Markdown report]
    I --> K[JSON evidence and source statuses]
    L[Task Scheduler / PS1 wrapper] --> M[Batch runner]
    M --> B
    M --> B2
    M --> K
```

---

## Implementation Units

```mermaid
flowchart TB
    U1[U1 Workspace foundation] --> U2[U2 Source catalog + criteria]
    U2 --> U3[U3 Acquisition adapters]
    U2 --> U4[U4 Filtering + scoring]
    U3 --> U4
    U4 --> U5[U5 Reporting + run state]
    U5 --> U6[U6 Batch runner + scheduling]
    U3 --> U6
```

- U1. **Create the first-class workspace and shared runtime foundation**

**Goal:** Establish a clean `job-search-agents/` workspace with shared domain types, environment loading, a test runner, and migration notes from `_tmp_job_finder/`.

**Requirements:** R1, R2, R12, R13, R15

**Dependencies:** None

**Files:**
- Create: `job-search-agents/package.json`
- Create: `job-search-agents/tsconfig.json`
- Create: `job-search-agents/.env.example`
- Create: `job-search-agents/app/models/job.types.ts`
- Create: `job-search-agents/app/models/source.types.ts`
- Create: `job-search-agents/app/models/run.types.ts`
- Create: `job-search-agents/tests/workspace-smoke.test.ts`
- Modify: `_tmp_job_finder/README.md`

**Approach:**
- Set up the new workspace as the implementation target while keeping `_tmp_job_finder/` intact as a reference during the build.
- Introduce a TypeScript-native test runner so later units can add deterministic parsing and scoring coverage.
- Define normalized types for `SourceDefinition`, `CandidateJob`, `ScoredJob`, and `SourceRunStatus` before adapter work starts.

**Execution note:** Test-first for workspace loading and model serialization; no behavioral scraping logic should be added before the shared types and harness exist.

**Patterns to follow:**
- `_tmp_job_finder/package.json`
- `_tmp_job_finder/tsconfig.json`

**Test scenarios:**
- Happy path: the workspace test runner can import the shared models and environment bootstrap without runtime errors.
- Edge case: missing optional environment variables still allow non-AI, non-Firecrawl code paths to load.
- Error path: required configuration for a selected adapter fails fast with a clear message instead of producing partial runtime state.

**Verification:**
- The new workspace can run a smoke test and is ready to receive the feature units without depending on `_tmp_job_finder/` internals.

---

- U2. **Load source definitions and search profile from repo-maintained inputs**

**Goal:** Parse `main/URL_empresas.md`, `main/URL_plataformas.md`, and `docs/references/job-search-profile.md` into normalized runtime inputs, then define the pilot subset for first execution.

**Requirements:** R1, R3, R4, R5, R6, R7

**Dependencies:** U1

**Files:**
- Create: `docs/references/job-search-profile.md`
- Create: `job-search-agents/app/config/source-files.ts`
- Create: `job-search-agents/app/config/search-profile.ts`
- Create: `job-search-agents/app/config/pilot-source-selection.ts`
- Create: `job-search-agents/app/config/portal-auth-strategies.ts`
- Create: `job-search-agents/app/services/load-sources.service.ts`
- Create: `job-search-agents/app/services/load-search-profile.service.ts`
- Create: `job-search-agents/app/utils/markdown-table.ts`
- Create: `job-search-agents/tests/load-sources.service.test.ts`
- Create: `job-search-agents/tests/load-search-profile.service.test.ts`

**Approach:**
- Parse markdown tables and plain URL lists without requiring manual code edits whenever the user adds a source to the markdown files.
- Parse the human-maintained search profile markdown into a normalized configuration object that adapters, filters, and scorers can share.
- Normalize company pages and external vacancy portals into a shared source model with fields such as `sourceType`, `searchMode`, `supportsDateFilter`, and `requiresAuth`.
- Add an explicit pilot selector that keeps all platform URLs and only the 15 preselected company URLs for the first implementation cycle.
- Encode the known auth strategy for validated platforms so `LinkedIn` and `Elempleo` resolve to `storageState`, while `Computrabajo` resolves to a dedicated persistent-profile flow.
- Store business-facing search criteria in one markdown reference so adapters, filters, and scorers do not drift apart.

**Patterns to follow:**
- `run-due-diligence-searches.ps1`
- `main/URL_empresas.md`
- `main/URL_plataformas.md`
- `docs/references/job-search-profile.md`

**Test scenarios:**
- Happy path: the loader returns all URLs from both markdown files with the expected source categories.
- Happy path: the search-profile loader returns keywords, title variants, location signals, experience signals, education signals, modality signals, and recency rules from `docs/references/job-search-profile.md`.
- Happy path: the pilot selector returns all URLs from `main/URL_plataformas.md` plus exactly the 15 preselected company URLs.
- Happy path: the validated platform entries resolve to the expected auth strategy metadata for `LinkedIn`, `Elempleo`, and `Computrabajo`.
- Edge case: a table row with an empty external-vacancy column still produces a valid source entry for the official company page.
- Edge case: a search-profile section is reordered or gains additional bullets without breaking the normalized loader contract.
- Edge case: duplicate URLs across files are preserved at source-load time and left for later deduplication at the vacancy level.
- Error path: malformed markdown in either a source file or the search-profile file produces a clear loader error that points to the offending input file.

**Verification:**
- A dry run can print a normalized source catalog plus the resolved search profile without hitting the network.

---

- U3. **Implement adapter-based vacancy acquisition with graceful source statuses**

**Goal:** Query each source through the correct adapter, use site search inputs and filters where possible, and emit normalized candidate jobs plus per-source status records.

**Requirements:** R1, R3, R4, R11, R15

**Dependencies:** U1, U2

**Files:**
- Create: `job-search-agents/app/adapters/source-adapter.ts`
- Create: `job-search-agents/app/adapters/generic-board.adapter.ts`
- Create: `job-search-agents/app/adapters/ats-page.adapter.ts`
- Create: `job-search-agents/app/adapters/browser-search.adapter.ts`
- Create: `job-search-agents/app/adapters/firecrawl-extract.adapter.ts`
- Create: `job-search-agents/app/services/auth-state.service.ts`
- Create: `job-search-agents/app/services/orchestrate-search.service.ts`
- Create: `job-search-agents/app/utils/normalize-date.ts`
- Create: `job-search-agents/tests/auth-state.service.test.ts`
- Create: `job-search-agents/tests/orchestrate-search.integration.test.ts`

**Approach:**
- Use Playwright-backed adapters for interactive search flows and filters, selecting by robust locators rather than brittle CSS-only selectors where the page supports user-facing labels.
- Allow static or semi-static sources to use a lighter extraction path when implementation confirms they do not need full browser automation.
- Capture `success`, `no_results`, `blocked`, and `error` as explicit source outcomes with timestamps and notes.
- Normalize visible publication dates into a recent/not-recent decision while preserving the raw source string for auditability.
- Treat login reuse as explicit configuration rather than assumed state: load `storageState` for `LinkedIn` and `Elempleo`, launch a dedicated persistent profile for `Computrabajo`, and record the source outcome if any auth precondition is missing or stale.

**Technical design:** *(directional guidance)*
- The adapter interface should separate `prepareSearch`, `collectListings`, and `collectDetails` concerns so a blocked search page can still return a source status without pretending to have vacancy data.

**Patterns to follow:**
- `_tmp_job_finder/app/services/scrape-sources.service.ts`
- `https://playwright.dev/docs/locators`
- `https://docs.firecrawl.dev/features/scrape`

**Test scenarios:**
- Happy path: an adapter returns normalized jobs with title, URL, raw description text, and a recent publication date.
- Happy path: the validated platform adapters reuse saved auth state and complete a real search journey before collecting results.
- Edge case: a source exposes only a listing page and no detail page, but still yields enough text for downstream filtering.
- Error path: a captcha or login wall marks the source as `blocked` and does not abort the overall orchestration run.
- Error path: expired `storageState` or an unusable persistent profile marks only that source as `blocked` or `error`, preserves evidence, and allows the rest of the run to continue.
- Error path: a single adapter timeout marks only that source as `error` while other sources continue.
- Integration: the orchestrator can merge results from at least two adapter types into one candidate list plus one source-status list.

**Verification:**
- A mixed-source dry run can complete with both successful candidates and blocked/error source records in the same run summary.

---

- U4. **Filter, score, explain, and deduplicate candidate jobs**

**Goal:** Apply the title-first rule, description validation, deterministic weighted scoring, and duplicate collapse to turn raw candidates into prioritized vacancy matches.

**Requirements:** R5, R6, R7, R8, R9, R10, R11, R12

**Dependencies:** U1, U2, U3

**Files:**
- Create: `job-search-agents/app/services/filter-jobs.service.ts`
- Create: `job-search-agents/app/services/score-jobs.service.ts`
- Create: `job-search-agents/app/services/dedupe-jobs.service.ts`
- Create: `job-search-agents/app/utils/normalize-text.ts`
- Create: `job-search-agents/tests/filter-jobs.service.test.ts`
- Create: `job-search-agents/tests/score-jobs.service.test.ts`
- Create: `job-search-agents/tests/dedupe-jobs.service.test.ts`

**Approach:**
- Keep a deterministic signal map: title terms carry the strongest weight, then description matches for location, experience, education, modality, and recency.
- Persist the matched terms and score breakdown so the report writer can expose priority while the JSON sidecar preserves the underlying evidence.
- Deduplicate by canonicalized URL first, then fall back to a company-title-date fingerprint when two portals mirror the same vacancy.
- Reserve AI fallback for ambiguous free-text descriptions that cannot be interpreted confidently through the deterministic rules alone.

**Execution note:** Test-first for filtering and scoring rules; these are the highest-leverage units to lock down before real-site runs.

**Technical design:** *(directional guidance)*
- Prefer score buckets such as `titleMatch`, `locationMatch`, `experienceMatch`, `educationMatch`, `modalityMatch`, and `recencyMatch`, then map aggregate points to `high`, `medium`, or `low`.

**Patterns to follow:**
- `docs/references/job-search-profile.md`
- Origin requirement priorities in `docs/brainstorms/2026-04-30-job-search-agents-requirements.md`

**Test scenarios:**
- Happy path: a vacancy with a compliance title plus Bogotá, 2 years, engineering, and hybrid signals becomes `high`.
- Happy path: a vacancy with a relevant title and only one useful description signal becomes `low` or `medium` according to the configured thresholds.
- Edge case: a vacancy with a strong title but no useful description signals is discarded.
- Edge case: a vacancy with duplicate URLs from two sources collapses to one final match while retaining source provenance in evidence.
- Error path: missing description text prevents scoring and routes the vacancy to discard or low-confidence handling instead of silently promoting it.
- Integration: a batch of mixed candidates produces stable priority buckets across repeated runs with the same inputs.

**Verification:**
- The scoring unit outputs explainable priority assignments and deterministic duplicate handling from fixture inputs alone.

---

- U5. **Write reports, evidence, and run history**

**Goal:** Produce the user-facing markdown report and the machine-readable evidence artifacts without partial writes or opaque failures.

**Requirements:** R12, R13, R14, R15

**Dependencies:** U1, U3, U4

**Files:**
- Create: `job-search-agents/app/services/report-writer.service.ts`
- Create: `job-search-agents/app/services/run-state.service.ts`
- Create: `job-search-agents/tests/report-writer.service.test.ts`
- Create: `job-search-agents/data/runs/.gitkeep`
- Create: `main/job_postings_to_check.md`

**Approach:**
- Write the primary artifact as a markdown table with the requested fields and a separate blocked-source section when relevant.
- Store a JSON sidecar per run with scored jobs, score explanations, source statuses, and timestamps to support debugging and future notifications.
- Use write-to-temp then rename semantics so interrupted runs do not leave corrupted result files.
- Track the last successful run timestamp separately from the report to support idempotent scheduling.

**Patterns to follow:**
- New dedicated deliverable file in `main/job_postings_to_check.md`

**Test scenarios:**
- Happy path: a run with matches writes a markdown report containing URL, title, publication date, and priority columns.
- Edge case: a run with zero matches still writes a report explaining that no relevant vacancies were found.
- Edge case: blocked sources appear in the run artifacts without polluting the selected-vacancy table.
- Error path: a failed write rolls back cleanly and does not overwrite the previous successful result file.
- Integration: score explanations in JSON line up with the priority shown in the markdown report.

**Verification:**
- A completed run leaves one human-readable report and one evidence artifact that describe the same selected jobs and source outcomes.

---

- U6. **Create the batch runner and Windows scheduling workflow**

**Goal:** Provide a single command entry point for the entire workflow and a PowerShell-based installation path for running it every 3 days.

**Requirements:** R2, R13, R14, R15

**Dependencies:** U3, U5

**Files:**
- Create: `job-search-agents/app/run.ts`
- Create: `job-search-agents/scripts/run-job-search.ps1`
- Create: `job-search-agents/scripts/install-scheduled-task.ps1`
- Create: `job-search-agents/README.md`
- Modify: `job-search-agents/package.json`

**Approach:**
- The runner should execute one search cycle end-to-end, exit with a useful status code, and surface a concise terminal summary for manual runs.
- The PowerShell wrapper should set up environment loading, invoke the Node runner, and produce a stable command for Task Scheduler.
- The scheduled-task installer should register an every-3-days trigger and document how to change or remove it later.
- Keep manual execution and scheduled execution on the same code path so behavior does not drift.

**Patterns to follow:**
- Script-driven workflow used by `run-due-diligence-searches.ps1`

**Test scenarios:**
- Happy path: a manual run invokes the orchestrator, writes artifacts, and exits successfully.
- Edge case: a run with only blocked sources still exits successfully if the report and evidence artifacts are produced.
- Error path: an unhandled fatal initialization error exits non-zero with a clear summary message.
- Integration: the PowerShell wrapper passes through the same configuration and output paths used by direct Node execution.

**Verification:**
- The user can run one script manually and later schedule the exact same script every 3 days without introducing a second execution path.

---

## System-Wide Impact

- **Interaction graph:** `main/URL_empresas.md`, `main/URL_plataformas.md`, and `docs/references/job-search-profile.md` become the maintained inputs; adapters consume the source catalog, filtering/scoring consumes the normalized search profile, and reporting writes both the user-facing artifact and the internal run evidence.
- **Error propagation:** adapter failures are captured as per-source statuses and only initialization or artifact-write failures should fail the full run.
- **State lifecycle risks:** deduplication must happen before report writing, run-state updates should occur only after a successful artifact write, and partial writes must not clobber the last good report.
- **API surface parity:** any future notification channel should consume the same normalized run artifacts rather than re-scraping or re-scoring.
- **Integration coverage:** at least one end-to-end dry run against a mix of company ATS pages and generic platforms is required to validate source loading, adapter selection, scoring, dedupe, and reporting together.
- **Unchanged invariants:** the workflow remains read-only against external job sites and read-only against the repo-maintained source lists; v1 does not submit applications or modify the source markdown files.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| Login, captcha, or anti-bot protection blocks high-value sources | Treat blocked access as a first-class run status, log it in the report/evidence, and keep the rest of the run alive |
| Existing Chrome tabs look authenticated manually but fail in automation | Do not rely on open tabs as a contract; require explicit `storageState` or persistent-profile handling and verify each portal by completing a real search |
| Validated auth state expires before a scheduled run | Persist per-portal evidence, fail that source with a clear status, and document a refresh workflow for `auth-state/` and `persistent-profiles/` |
| Site structure drift breaks selectors or listing extraction | Use adapter boundaries, resilient locators, fixture tests, and source-specific status notes so failures are isolated |
| Overusing AI introduces cost or unstable ranking behavior | Keep deterministic scoring as the default and reserve AI for ambiguous extraction fallback only |
| Every-3-day scheduling works manually but not through Task Scheduler | Use one PowerShell wrapper for both manual and scheduled execution and document the environment assumptions in the workspace README |

---

## Documentation / Operational Notes

- Document environment variables, browser/runtime prerequisites, and how to add or remove a source without editing code.
- Document how to edit `docs/references/job-search-profile.md` so keywords and profile-fit signals can change without touching implementation files.
- Include a short operator guide for running a manual dry run before enabling the scheduled task.
- Document where the markdown report and JSON evidence live and how to interpret blocked-source outcomes.
- Document how to refresh `storageState` files for `LinkedIn` and `Elempleo`, and how to preserve the dedicated persistent profile required by `Computrabajo`.

---

## Alternative Approaches Considered

- Extend `_tmp_job_finder/` in place with a Firecrawl-first loop: rejected because it keeps the temporary workspace shape, assumes generic LLM parsing for all sites, and fits dynamic search-form portals poorly.
- Build a fully agentic browser-only solution with no deterministic scoring layer: rejected because it raises cost and brittleness while the filtering rules are already explicit enough to encode directly.
- Use a long-running Express server plus `node-cron`: rejected because it solves the wrong operational problem for a workstation task that only needs to run once every 3 days.

---

## Success Metrics

- A single run completes across the configured sources without a full-run failure when one source is blocked or broken.
- The generated markdown artifact gives the user a short, relevant list of vacancies with URL, title, publication date, and priority.
- Re-running the same fixtures produces the same keep/discard and priority outcomes.

---

## Dependencies / Prerequisites

- Node.js 20+ on the machine that will run the batch job.
- Playwright browser binaries installed for interactive source handling.
- Auth material prepared on the target machine for the validated platforms: `storageState` files for `LinkedIn` and `Elempleo`, plus a dedicated persistent profile for `Computrabajo`.
- Optional Firecrawl credentials only if implementation confirms that some sources benefit from the static extraction fallback.
- Optional LLM credentials only if ambiguous-description fallback is enabled after the deterministic scorer is in place.
- Permission to register a Windows scheduled task on the target machine.
- Explicit user confirmation is required before the first real execution of the pilot plan after implementation is complete.

---

## Phased Delivery

### Phase 1

- Land the new workspace, source loading, search-profile loading, validated auth-state handling for `LinkedIn`/`Elempleo`/`Computrabajo`, deterministic filtering/scoring, reporting, and a manual batch runner.
- Validate against the pilot source set: all URLs from `main/URL_plataformas.md` plus the 15 preselected URLs from `main/URL_empresas.md`.
- Stop for explicit user confirmation before launching the first real end-to-end execution outside fixture or dry-run checks.

### Phase 2

- Broaden adapter coverage across the full source list, add blocked-source handling notes per portal, harden unattended scheduling, and wire in the Task Scheduler installer.
- Add the optional Firecrawl or AI fallbacks only where implementation proves the deterministic adapter path is insufficient.

---

## Documentation Plan

- Add `docs/references/job-search-profile.md` as the editable source of truth for search terms and fit criteria.
- Add `job-search-agents/README.md` with setup, dry-run, output interpretation, and scheduling instructions.
- Update `_tmp_job_finder/README.md` to mark it as a reference prototype once the new workspace exists.

---

## Operational / Rollout Notes

- Start with manual dry runs and inspect the markdown + JSON artifacts before enabling the scheduled task.
- Schedule the task only after the machine-specific environment variables and browser installation are confirmed.
- Expect a short tuning pass on source-specific adapter notes as real portals are exercised for the first time.
- After implementation is ready, ask the user again before executing the pilot against live sources; do not assume approval from the planning step.

---

## Sources & References

- **Origin document:** `docs/brainstorms/2026-04-30-job-search-agents-requirements.md`
- Search profile reference: `docs/references/job-search-profile.md`
- Validation evidence: `plans/2026-05-02-164658-resultados-exitosos-ingreso-plataformas.md`
- Related code: `_tmp_job_finder/app/services/scrape-sources.service.ts`
- Related code: `_tmp_job_finder/app/controllers/cron.controller.ts`
- Related code: `run-due-diligence-searches.ps1`
- External docs: `https://playwright.dev/docs/locators`
- External docs: `https://docs.firecrawl.dev/features/scrape`

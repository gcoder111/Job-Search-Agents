---
title: Authenticated Access For Agent Scraping Research Plan
type: research-plan
status: draft
date: 2026-04-30
origin: Follow-up research on login-gated job portals for agent-based scraping
---

# Authenticated Access For Agent Scraping Research Plan

## Overview

Capture the current research on how other teams handle login-gated sites before scraping, and define a safe, staged experiment plan to evaluate which approach is most viable for this repo's job-search workflow.

This document is intended for later execution, not immediate implementation.

---

## Problem Statement

The job-search plan depends on querying sources listed in `main/URL_plataformas.md`, but live checks on April 30, 2026 showed that some portals do not expose reliable authenticated access to automation just because the page is already open in Chrome.

Observed examples from local verification on 2026-04-30:

- `LinkedIn Jobs` loaded as guest.
- `Elempleo` redirected to unauthorized login.
- `Computrabajo` was inconsistent across runs, at times returning public results and at times blocking automation.
- `Michael Page`, `Magneto`, and `Adecco` exposed usable public search flows.

This creates a need for an explicit authenticated-access strategy instead of relying on manually opened tabs.

---

## Executed Findings On 2026-05-02

The repo now includes a reusable local auth experiment under `job-search-agents/app/experiments/` that validates whether a manual login can be persisted with Playwright `storageState` and then reused in a second clean browser context.

Implemented local flow:

- `portal-storage-state.js`: reusable auth runner that accepts a portal key and exercises the same `storageState` flow for each supported protected portal.
- `portal-auth-config.js`: portal-specific auth detectors and target URLs.
- `linkedin-storage-state.js`: compatibility wrapper that now delegates to the generic runner.
- Local ignored auth artifacts under `job-search-agents/auth-state/`.
- Local result evidence under `job-search-agents/results/`.

Executed results:

- `LinkedIn Jobs`: `supported`
  - Headed manual login was detected after about `104095 ms`.
  - `storageState` saved an authenticated session that included `li_at`.
  - A second fresh Playwright context reopened `https://www.linkedin.com/jobs/` and remained authenticated.
  - Evidence: `job-search-agents/results/linkedin-storage-state-result.json`

- `Elempleo`: `supported`
  - Initial access redirected to `iniciar-sesion?...Unauthorized`.
  - Headed manual login was detected after about `27420 ms`.
  - After saving `storageState`, a second fresh Playwright context reopened `https://www.elempleo.com/co/homeusuario` and remained authenticated.
  - Evidence: `job-search-agents/results/elempleo-storage-state-result.json`

Current practical conclusion:

- For at least two protected portals in `main/URL_plataformas.md`, `Playwright storageState` is now locally validated as a viable authentication persistence strategy after one manual login bootstrap.
- The repo should treat `storageState` as the preferred first implementation path for protected portal adapters, with portal-specific auth detection rules.

---

## Research Summary From GitHub

### Pattern 1: Authenticate once and reuse browser state

The strongest recurring pattern is to perform login once, save authenticated browser state, and reuse it later.

- Playwright documents `storageState` as the primary mechanism to persist authenticated state across runs.
- The same guidance covers reuse of `cookies`, `localStorage`, and `IndexedDB`.
- Playwright also documents a fallback for sites that store relevant state in `sessionStorage`.

Reference:
- https://github.com/microsoft/playwright/blob/main/docs/src/auth.md

### Pattern 2: Use a persistent automation profile

Another common pattern is to run the browser with a dedicated persistent profile so cookies and local state survive between runs.

- Playwright exposes this through `launchPersistentContext(userDataDir)`.
- This is attractive for periodic batch jobs because the agent can reuse prior state without reauthenticating every run.
- Playwright warns against automating the user's main default Chrome profile and recommends using a separate automation profile.

Reference:
- https://github.com/microsoft/playwright/blob/main/docs/src/api/class-browsertype.md

### Pattern 3: Attach to an already running Chromium instance over CDP

Some projects avoid relaunching the browser and instead attach to an existing Chromium instance through the Chrome DevTools Protocol.

- Playwright exposes this via `connectOverCDP(...)`.
- This may help when a human logs in first and the agent later reuses that same live browser instance.
- This is lower-fidelity than native Playwright control and depends on launching the browser in a CDP-compatible way.

Reference:
- https://github.com/microsoft/playwright/blob/main/docs/src/api/class-browsertype.md

### Pattern 4: Login in browser, then hand cookies to HTTP scraping

A simpler pattern is to log in with browser automation, export cookies, and then continue scraping through an HTTP client.

- A small Selenium example logs in, collects cookies from the browser, and injects them into `requests.Session()`.
- This only works when the post-login target can be fetched directly over HTTP without needing ongoing browser interaction.

Reference:
- https://github.com/racinger/scrape-behind-login/blob/31e544f1a7bff19163b92f8660dc81d81fa538ee/scrape.py

### Pattern 5: Keep per-session cookies and rotate sessions

Scraping frameworks often treat authentication and anti-bot stability as a session-management problem.

- Crawlee uses `useSessionPool: true` and `persistCookiesPerSession: true`.
- This is especially useful when some portals intermittently block or degrade sessions.
- The model fits long-lived crawlers, but the session-persistence idea also applies to a scheduled batch job.

References:
- https://github.com/apify/crawlee/blob/master/docs/guides/session_management_http.ts
- https://github.com/apify/crawlee/blob/master/docs/guides/proxy_management_session_playwright.ts

### Pattern 6: Reuse a real browser profile, but only through a slim copy

One especially relevant project uses a real Chrome profile for authenticated clipping and avoids copying the entire profile by cloning only auth-relevant files into a temporary slim profile.

- This addresses the "I already have access in my normal browser" problem.
- It still treats profile reuse as explicit engineering work, not as something that happens automatically because a tab is open.
- It may be a useful inspiration if direct `storageState` is insufficient for some portals.

Reference:
- https://github.com/chenchen1010/authenticated-obsidian-web-clipping/blob/main/README.md

---

## Practical Conclusions For This Repo

### What the research suggests

- The most standard solution is not "reuse open tabs", but "persist authenticated state explicitly".
- The best-supported path is Playwright `storageState`.
- The second most promising path is a dedicated persistent automation profile.
- CDP attachment is promising only if the running browser is launched in a way that actually exposes a reusable debugging endpoint.
- Cookie handoff to HTTP clients is only worth trying on portals whose detail pages are directly fetchable after login.

### What this means for the job-search agents plan

- Login-gated portals should not be assumed accessible just because they are open on screen.
- Auth support should be implemented as an optional adapter capability, not as a universal assumption.
- Public portals can continue to use the simpler browser-search flow.
- Protected portals should be tested individually and marked `supported`, `blocked`, or `manual-auth-only`.

---

## Recommended Evaluation Order

1. Test `storageState` with one protected portal.
2. If that fails, test a dedicated persistent automation profile.
3. If that fails, test CDP attachment to a manually logged browser session.
4. If browser-auth succeeds but scraping still does not require active rendering, test cookie handoff to HTTP.
5. If none of the above are stable, keep the portal in `blocked` status for v1.

---

## Deferred Experiment Plan

### Goal

Determine the most reliable and lowest-maintenance way to support authenticated access for at least one login-gated portal in the pilot source set.

### Candidate portals

- `LinkedIn Jobs`
- `Elempleo`
- `Computrabajo`

### Experiment E1: Playwright `storageState`

**Hypothesis:** A successful interactive login can be saved and reused across later runs for one protected portal.

**Steps:**

1. Create a dedicated auth setup script for one portal.
2. Log in once through Playwright in headed mode.
3. Save `storageState` to a local ignored file.
4. Start a fresh Playwright context using that saved state.
5. Open the target search page and validate whether authenticated UI is still present.
6. Run a search aligned with the plan, for example `riesgo` in `Bogotá` where supported.

**Success criteria:**

- The second run starts already authenticated.
- Search results load without redirecting to login.
- The session remains valid long enough to collect at least one listing page and one detail page.

**Failure signals:**

- Redirect to login.
- Guest-only UI.
- Cookies saved but not honored on reload.
- Immediate anti-bot or captcha escalation.

### Reusable Local Flow For E1

The local reusable flow now implemented in the workspace is:

1. Launch a protected portal in headed Chromium through `portal-storage-state.js <portal> --wait-for-auth`.
2. Wait for a portal-specific auth detector to confirm that the live manual session is authenticated.
3. Save `storageState` to `job-search-agents/auth-state/<portal>.json`.
4. Launch a second clean Playwright context with that saved state.
5. Reopen the portal target URL and verify that the second context is still authenticated.
6. Write machine-readable evidence to `job-search-agents/results/<portal>-storage-state-result.json`.

Current supported portal keys in the reusable flow:

- `linkedin`
- `elempleo`

### Experiment E2: Dedicated persistent automation profile

**Hypothesis:** A dedicated browser profile used only for automation will survive better than one-off stored state.

**Steps:**

1. Create a separate Chrome/Chromium profile for automation.
2. Log in manually once in that profile.
3. Launch automation against that profile with a persistent context.
4. Reopen the target portal on a new run.
5. Validate auth state and execute a site-native search.

**Success criteria:**

- Authentication survives browser restarts.
- Automation can open the portal without re-login.
- Search and listing navigation remain stable for repeated runs.

**Failure signals:**

- Browser refuses to automate the profile reliably.
- Session is lost between launches.
- Portal still treats the automated run as unauthenticated.

### Experiment E3: CDP attach to a manually logged browser

**Hypothesis:** If the browser is launched with remote debugging enabled, the agent can attach to the same authenticated live session.

**Steps:**

1. Launch Chromium/Chrome for Testing with remote debugging enabled.
2. Log in manually to one protected portal.
3. Attach Playwright or another agent over CDP.
4. Inspect whether the same authenticated page context is visible.
5. Attempt one real search flow.

**Success criteria:**

- The attached automation sees the same authenticated state as the manual session.
- Search actions work without forcing a second login.

**Failure signals:**

- The attached context only sees guest state.
- The browser instance is not attachable in a stable way.
- The portal invalidates the session once automation takes over.

### Experiment E4: Browser login followed by cookie handoff to HTTP

**Hypothesis:** Some portals only require browser automation for login, after which simple HTTP requests with the same cookies are enough.

**Steps:**

1. Log in through browser automation.
2. Export cookies.
3. Recreate the session in an HTTP client.
4. Request one search result page and one job detail page directly.
5. Compare returned content with the browser-rendered content.

**Success criteria:**

- The HTTP client receives authenticated content.
- The returned HTML contains usable listing or detail data.

**Failure signals:**

- Server returns login page despite valid cookies.
- Critical content is JS-only and absent from raw responses.

---

## Decision Rule After Experiments

- If E1 works, prefer `storageState`.
- If E1 fails but E2 works, prefer a dedicated persistent automation profile.
- If E1 and E2 fail but E3 works, consider CDP as a manual-assisted fallback, not as the default unattended batch path.
- If browser-based auth works but E4 also works, use browser auth only for session bootstrap and switch to HTTP where possible.
- If all experiments fail for a portal, keep it as `blocked` in v1 and preserve graceful degradation.

Based on the executed results from May 2, 2026:

- E1 already works for `LinkedIn Jobs`.
- E1 already works for `Elempleo`.
- E2, E3, and E4 remain optional follow-up work only if unattended reauthentication, session longevity, or HTTP fallback become necessary later.

---

## Recommended Next Implementation Slice

When this plan is resumed, the first concrete implementation task should be:

1. Reuse the existing local ignored auth-state directory in `job-search-agents/auth-state/`.
2. Promote the reusable `portal-storage-state.js` flow into the eventual protected-portal adapter layer.
3. Add one search-after-auth validation per supported protected portal, not just auth-presence validation.
4. Document operational refresh rules for when a saved auth state expires and needs a fresh manual bootstrap.
5. Only if `storageState` stops being stable for a portal, fall back to E2 or E3.

---

## Notes

- This document is intentionally separate from `docs/plans/` because it is a future-use research plan, not the main implementation plan for the job-search agents feature.
- This research should be revisited before any attempt to automate protected portals in production.

---

## References

- Playwright authentication: https://github.com/microsoft/playwright/blob/main/docs/src/auth.md
- Playwright browser connection and persistent context: https://github.com/microsoft/playwright/blob/main/docs/src/api/class-browsertype.md
- Crawlee session management: https://github.com/apify/crawlee/blob/master/docs/guides/session_management_http.ts
- Crawlee Playwright session persistence: https://github.com/apify/crawlee/blob/master/docs/guides/proxy_management_session_playwright.ts
- Selenium cookie handling: https://github.com/SeleniumHQ/seleniumhq.github.io/blob/trunk/website_and_docs/content/documentation/webdriver/interactions/cookies.en.md
- Login then cookie handoff example: https://github.com/racinger/scrape-behind-login/blob/31e544f1a7bff19163b92f8660dc81d81fa538ee/scrape.py
- Real-profile authenticated clipping example: https://github.com/chenchen1010/authenticated-obsidian-web-clipping/blob/main/README.md

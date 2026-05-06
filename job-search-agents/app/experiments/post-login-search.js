import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "playwright";
import {
  loadSearchProfile,
  resolveRequestedSearchKeyword,
} from "../services/load-search-profile.js";
import {
  buildExperimentPaths,
  buildPersistentProfilePaths,
} from "./auth-result.js";
import {
  buildPostLoginSearchAggregatePath,
  buildPostLoginSearchPaths,
} from "./post-login-search-helpers.js";
import {
  getPostLoginSearchConfig,
  listPostLoginSearchPortals,
} from "./post-login-search-config.js";
import { getPortalConfig } from "./portal-auth-config.js";
import { classifyPortalProbe } from "./platform-search-probe-helpers.js";

const cookieButtonSelectors = [
  'button:has-text("Aceptar")',
  'button:has-text("Accept")',
  'button:has-text("Acepto")',
  'button:has-text("Entendido")',
  'button:has-text("Allow")',
  'button:has-text("Got it")',
];

function parseArgs(argv) {
  const positional = [];
  const flags = new Set();

  for (const token of argv) {
    if (token.startsWith("--")) {
      flags.add(token);
    } else {
      positional.push(token);
    }
  }

  return {
    keyword: positional[0],
    portalKeys: positional.slice(1),
    flags,
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildStatusSignals({ url, title, bodyText, responseStatus }) {
  const currentUrl = (url || "").toLowerCase();
  const currentTitle = (title || "").toLowerCase();
  const text = (bodyText || "").toLowerCase();

  const blockedByAuth =
    currentUrl.includes("login") ||
    currentUrl.includes("signin") ||
    currentUrl.includes("iniciar-sesion") ||
    currentUrl.includes("/acceso/") ||
    text.includes("inicia sesion") ||
    text.includes("iniciar sesion") ||
    text.includes("sign in to continue") ||
    currentTitle.includes("sign in");

  const blockedByError =
    (typeof responseStatus === "number" && responseStatus >= 400) ||
    currentTitle.includes("403") ||
    text.includes("403") ||
    text.includes("forbidden") ||
    text.includes("access denied") ||
    text.includes("captcha") ||
    text.includes("verify you are human");

  return { blockedByAuth, blockedByError };
}

async function ensureResultsDir(rootDir) {
  await fs.mkdir(path.join(rootDir, "results"), { recursive: true });
}

async function dismissCookieBanners(page) {
  for (const selector of cookieButtonSelectors) {
    const button = page.locator(selector).first();

    try {
      if (await button.isVisible({ timeout: 1000 })) {
        await button.click({ timeout: 2000 });
        await page.waitForTimeout(500);
      }
    } catch {
      // Ignore banners that are missing or detached.
    }
  }
}

async function collectSignals(page, context) {
  const cookies = await context.cookies();
  const cookieNames = cookies.map((cookie) => cookie.name).sort();
  const currentUrl = page.url();
  const title = await page.title().catch(() => "");
  const bodyText = await page.locator("body").innerText().catch(() => "");
  const passwordInputCount = await page
    .locator('input[type="password"]')
    .count()
    .catch(() => 0);

  return {
    currentUrl,
    title,
    bodyText,
    cookieNames,
    passwordInputCount,
  };
}

async function waitForSearchNavigation(page, config) {
  if (config.expectedUrlKeyword) {
    try {
      await page.waitForFunction(
        (expectedUrlKeyword) => window.location.href.includes(expectedUrlKeyword),
        config.expectedUrlKeyword,
        { timeout: 15000 }
      );
    } catch {
      // Some flows render results without changing the URL immediately.
    }
  }

  try {
    await page.waitForLoadState("networkidle", { timeout: 10000 });
  } catch {
    await page.waitForTimeout(3000);
  }
}

async function submitPortalSearch(page, config, keyword) {
  const input = page.locator(config.keywordInputSelector).first();
  await input.waitFor({ state: "visible", timeout: 30000 });
  await input.click({ timeout: 5000 });
  await input.fill(keyword, { timeout: 5000 });

  if (config.submitAction === "enter") {
    await input.press("Enter");
  } else {
    await page.locator(config.submitButtonSelector).first().click({ timeout: 5000 });
  }

  await waitForSearchNavigation(page, config);
}

function extractSnippet(bodyText, searchTerm) {
  if (!bodyText) return "";

  const normalizedText = bodyText.replace(/\s+/g, " ").trim();
  const lowerText = normalizedText.toLowerCase();
  const lowerTerm = searchTerm.toLowerCase();
  const index = lowerText.indexOf(lowerTerm);

  if (index === -1) {
    return normalizedText.slice(0, 240);
  }

  const start = Math.max(0, index - 80);
  const end = Math.min(normalizedText.length, index + 160);
  return normalizedText.slice(start, end);
}

async function openPortalSession(rootDir, config, headed) {
  if (config.sessionStrategy === "persistentProfile") {
    const persistentPaths = buildPersistentProfilePaths(rootDir, config.key);
    const context = await chromium.launchPersistentContext(persistentPaths.userDataDir, {
      headless: !headed,
      viewport: { width: 1440, height: 1100 },
      locale: "es-CO",
    });
    const page = context.pages()[0] || (await context.newPage());

    return { context, page };
  }

  const experimentPaths = buildExperimentPaths(rootDir, config.key);
  const browser = await chromium.launch({ headless: !headed });
  const context = await browser.newContext({
    storageState: experimentPaths.storageStatePath,
    viewport: { width: 1440, height: 1100 },
    locale: "es-CO",
  });
  const page = await context.newPage();

  return { browser, context, page };
}

async function closePortalSession(session) {
  await session.context.close();

  if (session.browser) {
    await session.browser.close();
  }
}

async function runPortalSearch(rootDir, portalKey, keyword, flags) {
  const config = getPostLoginSearchConfig(portalKey);
  const authConfig = getPortalConfig(portalKey);
  const paths = buildPostLoginSearchPaths(rootDir, portalKey, keyword);
  const headed = flags.has("--headed")
    ? true
    : flags.has("--headless")
      ? false
      : config.defaultHeaded;
  const session = await openPortalSession(rootDir, config, headed);

  let responseStatus = null;
  let searchSubmitted = false;

  try {
    const response = await session.page.goto(config.targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    responseStatus = response?.status() ?? null;

    await session.page.waitForTimeout(3500);
    await dismissCookieBanners(session.page);

    const beforeSignals = await collectSignals(session.page, session.context);
    const authenticatedBeforeSearch = authConfig.detectAuthenticated(beforeSignals);

    await submitPortalSearch(session.page, config, keyword);
    searchSubmitted = true;

    const afterSignals = await collectSignals(session.page, session.context);
    const authenticatedAfterSearch = authConfig.detectAuthenticated(afterSignals);
    const bodyText = afterSignals.bodyText || "";
    const lowerText = bodyText.toLowerCase();
    const keywordPattern = new RegExp(escapeRegExp(keyword), "ig");
    const keywordMentions = (bodyText.match(keywordPattern) || []).length;
    const linkMentions = await session.page
      .locator("a")
      .filter({ hasText: new RegExp(escapeRegExp(keyword), "i") })
      .count()
      .catch(() => 0);
    const finalUrl = session.page.url();
    const title = await session.page.title().catch(() => "");

    const resultsSignalFound =
      (config.expectedUrlKeyword && finalUrl.includes(config.expectedUrlKeyword)) ||
      lowerText.includes(config.resultsMarker) ||
      keywordMentions > 0 ||
      linkMentions > 0;

    const { blockedByAuth, blockedByError } = buildStatusSignals({
      url: finalUrl,
      title,
      bodyText,
      responseStatus,
    });

    const verdict = classifyPortalProbe({
      blockedByAuth: blockedByAuth || !authenticatedBeforeSearch || !authenticatedAfterSearch,
      blockedByError,
      searchInputFound: true,
      searchSubmitted,
      resultsSignalFound,
    });

    await session.page.screenshot({ path: paths.screenshotPath, fullPage: true });

    const result = {
      portal: portalKey,
      displayName: config.displayName,
      keyword,
      attemptedAt: new Date().toISOString(),
      targetUrl: config.targetUrl,
      sessionStrategy: config.sessionStrategy,
      headed,
      responseStatus,
      authenticatedBeforeSearch,
      authenticatedAfterSearch,
      searchSubmitted,
      resultsSignalFound,
      keywordMentions,
      linkMentions,
      finalUrl,
      title,
      verdict,
      blockedByAuth,
      blockedByError,
      textSnippet: extractSnippet(bodyText, keyword),
      screenshotPath: paths.screenshotPath,
      beforeSignals,
      afterSignals,
    };

    await fs.writeFile(paths.resultPath, JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    try {
      await session.page.screenshot({ path: paths.screenshotPath, fullPage: true });
    } catch {
      // Ignore screenshot failures after fatal navigation errors.
    }

    const result = {
      portal: portalKey,
      displayName: config.displayName,
      keyword,
      attemptedAt: new Date().toISOString(),
      targetUrl: config.targetUrl,
      sessionStrategy: config.sessionStrategy,
      headed,
      responseStatus,
      authenticatedBeforeSearch: false,
      authenticatedAfterSearch: false,
      searchSubmitted,
      resultsSignalFound: false,
      keywordMentions: 0,
      linkMentions: 0,
      finalUrl: session.page.url(),
      title: "",
      verdict: "error-blocked",
      blockedByAuth: false,
      blockedByError: true,
      textSnippet: "",
      screenshotPath: paths.screenshotPath,
      errorMessage,
    };

    await fs.writeFile(paths.resultPath, JSON.stringify(result, null, 2));
    return result;
  } finally {
    await closePortalSession(session);
  }
}

export async function main(argv = process.argv.slice(2)) {
  const { keyword: requestedKeyword, portalKeys, flags } = parseArgs(argv);
  const rootDir = path.resolve(path.join(import.meta.dirname, "..", ".."));
  const repoRoot = path.resolve(rootDir, "..");
  const searchProfile = await loadSearchProfile({ repoRoot });
  const keyword = resolveRequestedSearchKeyword(requestedKeyword, searchProfile);
  const selectedPortals =
    portalKeys.length > 0 ? portalKeys : listPostLoginSearchPortals();

  await ensureResultsDir(rootDir);

  const results = [];

  for (const portalKey of selectedPortals) {
    results.push(await runPortalSearch(rootDir, portalKey, keyword, flags));
  }

  const aggregate = {
    keyword,
    searchProfilePath: searchProfile.documentPath,
    portals: selectedPortals,
    testedAt: new Date().toISOString(),
    results,
  };

  const aggregatePath = buildPostLoginSearchAggregatePath(rootDir, keyword);
  await fs.writeFile(aggregatePath, JSON.stringify(aggregate, null, 2));
  console.log(JSON.stringify({ aggregatePath, results }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

export { runPortalSearch };

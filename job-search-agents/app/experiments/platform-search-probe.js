import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import {
  loadSearchProfile,
  resolveRequestedSearchKeyword,
} from "../services/load-search-profile.js";
import {
  buildResultPath,
  buildScreenshotPath,
  classifyPortalProbe,
  isSearchInputCandidate,
  parsePlatformUrls,
  slugFromUrl,
} from "./platform-search-probe-helpers.js";

const requestedKeyword = process.argv[2];
const rootDir = path.resolve(path.join(import.meta.dirname, "..", ".."));
const repoRoot = path.resolve(rootDir, "..");
const platformFilePath = path.join(repoRoot, "main", "URL_plataformas.md");

const commonSearchSelectors = [
  'input[type="search"]',
  'input[placeholder*="buscar" i]',
  'input[placeholder*="busca" i]',
  'input[placeholder*="cargo" i]',
  'input[placeholder*="empleo" i]',
  'input[placeholder*="job" i]',
  'input[placeholder*="search" i]',
  'input[aria-label*="buscar" i]',
  'input[aria-label*="search" i]',
  'input[name*="search" i]',
  'input[name*="keyword" i]',
  'input[name*="query" i]',
  'input[id*="search" i]',
  'input[id*="keyword" i]',
  'input[type="text"]',
];

const cookieButtonSelectors = [
  'button:has-text("Aceptar")',
  'button:has-text("Accept")',
  'button:has-text("Acepto")',
  'button:has-text("Entendido")',
  'button:has-text("Allow")',
  'button:has-text("Got it")',
];

function buildStatusSignals({ url, title, bodyText, responseStatus }) {
  const currentUrl = (url || "").toLowerCase();
  const currentTitle = (title || "").toLowerCase();
  const text = (bodyText || "").toLowerCase();

  const blockedByAuth =
    currentUrl.includes("login") ||
    currentUrl.includes("signin") ||
    currentUrl.includes("iniciar-sesion") ||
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

async function ensureResultsDir() {
  await fs.mkdir(path.join(rootDir, "results"), { recursive: true });
}

async function dismissCookieBanners(page) {
  for (const selector of cookieButtonSelectors) {
    const button = page.locator(selector).first();
    try {
      if (await button.isVisible({ timeout: 1500 })) {
        await button.click({ timeout: 1500 });
        await page.waitForTimeout(500);
      }
    } catch {
      // Ignore missing or detached banners.
    }
  }
}

async function findSearchInput(page) {
  for (const selector of commonSearchSelectors) {
    const locator = page.locator(selector);
    const count = await locator.count();

    for (let index = 0; index < count; index += 1) {
      const candidate = locator.nth(index);

      try {
        const visible = await candidate.isVisible({ timeout: 1000 });
        if (!visible) continue;

        const inputType = (await candidate.getAttribute("type")) || "";
        if (["hidden", "password", "email", "tel"].includes(inputType.toLowerCase())) {
          continue;
        }

        const name = (await candidate.getAttribute("name")) || "";
        const id = (await candidate.getAttribute("id")) || "";
        const placeholder = (await candidate.getAttribute("placeholder")) || "";
        const ariaLabel = (await candidate.getAttribute("aria-label")) || "";

        if (
          !isSearchInputCandidate({
            type: inputType,
            name,
            id,
            placeholder,
            ariaLabel,
          })
        ) {
          continue;
        }

        return candidate;
      } catch {
        // Ignore detached candidates.
      }
    }
  }

  return null;
}

async function submitSearch(page, input, searchTerm) {
  await input.click({ timeout: 3000 });
  await input.fill(searchTerm, { timeout: 3000 });
  await input.press("Enter");

  try {
    await page.waitForLoadState("networkidle", { timeout: 8000 });
  } catch {
    await page.waitForTimeout(2500);
  }

  const buttons = page.getByRole("button", {
    name: /buscar|search|find|empleos|jobs|vacantes/i,
  });

  if ((await buttons.count()) > 0) {
    try {
      await buttons.first().click({ timeout: 2000 });
      await page.waitForTimeout(2500);
    } catch {
      // Some pages search on Enter only.
    }
  }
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

async function probePlatform(browser, targetUrl, searchTerm) {
  const slug = slugFromUrl(targetUrl);
  const screenshotPath = buildScreenshotPath(rootDir, slug);
  const resultPath = buildResultPath(rootDir, slug);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    locale: "es-CO",
  });
  const page = await context.newPage();

  let responseStatus = null;
  let searchInputFound = false;
  let searchSubmitted = false;
  let resultsSignalFound = false;
  let errorMessage = null;

  try {
    const response = await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    responseStatus = response?.status() ?? null;

    await page.waitForTimeout(2500);
    await dismissCookieBanners(page);

    const searchInput = await findSearchInput(page);
    searchInputFound = Boolean(searchInput);

    if (searchInput) {
      await submitSearch(page, searchInput, searchTerm);
      searchSubmitted = true;
    }

    await page.waitForTimeout(2500);

    const finalUrl = page.url();
    const title = await page.title();
    const bodyText = await page.locator("body").innerText().catch(() => "");
    const lowerText = bodyText.toLowerCase();
    const keywordMentions = (lowerText.match(new RegExp(searchTerm.toLowerCase(), "g")) || [])
      .length;
    const linkMentions = await page
      .locator("a")
      .filter({ hasText: new RegExp(searchTerm, "i") })
      .count()
      .catch(() => 0);

    resultsSignalFound =
      keywordMentions > 1 ||
      linkMentions > 0 ||
      lowerText.includes("vacantes") ||
      lowerText.includes("jobs found") ||
      lowerText.includes("empleos encontrados");

    const { blockedByAuth, blockedByError } = buildStatusSignals({
      url: finalUrl,
      title,
      bodyText,
      responseStatus,
    });

    const verdict = classifyPortalProbe({
      blockedByAuth,
      blockedByError,
      searchInputFound,
      searchSubmitted,
      resultsSignalFound,
    });

    await page.screenshot({ path: screenshotPath, fullPage: true });

    const result = {
      slug,
      targetUrl,
      keyword: searchTerm,
      attemptedAt: new Date().toISOString(),
      responseStatus,
      title,
      finalUrl,
      searchInputFound,
      searchSubmitted,
      resultsSignalFound,
      keywordMentions,
      linkMentions,
      verdict,
      blockedByAuth,
      blockedByError,
      textSnippet: extractSnippet(bodyText, searchTerm),
      screenshotPath,
      errorMessage,
    };

    await fs.writeFile(resultPath, JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : String(error);

    try {
      await page.screenshot({ path: screenshotPath, fullPage: true });
    } catch {
      // Ignore screenshot failures after fatal navigation errors.
    }

    const result = {
      slug,
      targetUrl,
      keyword: searchTerm,
      attemptedAt: new Date().toISOString(),
      responseStatus,
      title: "",
      finalUrl: page.url(),
      searchInputFound,
      searchSubmitted,
      resultsSignalFound,
      keywordMentions: 0,
      linkMentions: 0,
      verdict: "error-blocked",
      blockedByAuth: false,
      blockedByError: true,
      textSnippet: "",
      screenshotPath,
      errorMessage,
    };

    await fs.writeFile(resultPath, JSON.stringify(result, null, 2));
    return result;
  } finally {
    await context.close();
  }
}

async function main() {
  await ensureResultsDir();
  const searchProfile = await loadSearchProfile({ repoRoot });
  const keyword = resolveRequestedSearchKeyword(requestedKeyword, searchProfile);

  const platformFileContents = await fs.readFile(platformFilePath, "utf8");
  const urls = parsePlatformUrls(platformFileContents);
  const aggregateResultPath = path.join(
    rootDir,
    "results",
    `platform-search-probe-${keyword}.json`
  );
  const browser = await chromium.launch({ headless: true });

  try {
    const results = [];

    for (const url of urls) {
      results.push(await probePlatform(browser, url, keyword));
    }

    const aggregate = {
      keyword,
      searchProfilePath: searchProfile.documentPath,
      testedAt: new Date().toISOString(),
      platformFilePath,
      totalUrls: urls.length,
      results,
    };

    await fs.writeFile(aggregateResultPath, JSON.stringify(aggregate, null, 2));
    console.log(JSON.stringify(aggregate, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

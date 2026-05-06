import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import {
  buildPublicSearchUrl,
  parseAdeccoListingsFromText,
  parseMagnetoListingsFromText,
  parseMichaelPageListingsFromText,
} from "./browser-search.adapter.js";
import { createAcquireResult } from "./source-adapter.js";

function buildResultArtifactPath(workspaceRoot, portalKey, keyword) {
  return path.join(
    workspaceRoot,
    "results",
    `${portalKey}-live-search-${keyword.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`
  );
}

function buildScreenshotArtifactPath(workspaceRoot, portalKey, keyword) {
  return path.join(
    workspaceRoot,
    "results",
    `${portalKey}-live-search-${keyword.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`
  );
}

function convertPublicListingToCandidate(source, resultUrl, bodyText, listing) {
  return {
    sourceId: source.sourceId,
    title: listing.title,
    company: listing.company,
    url: resultUrl,
    description: [
      listing.title,
      listing.company,
      listing.location,
      listing.contractType,
      listing.salary,
      listing.summary,
      bodyText,
    ]
      .filter(Boolean)
      .join("\n"),
    publicationDateRaw: listing.publicationDateRaw || "",
  };
}

function parsePublicListings(portalKey, bodyText) {
  if (portalKey === "magneto365") {
    return parseMagnetoListingsFromText(bodyText);
  }
  if (portalKey === "adecco") {
    return parseAdeccoListingsFromText(bodyText);
  }
  if (portalKey === "michael-page") {
    return parseMichaelPageListingsFromText(bodyText).filter((listing) =>
      /riesgo|risk/i.test(listing.title + " " + (listing.summary || ""))
    );
  }
  return [];
}

export async function acquireFromGenericBoard(source, { workspaceRoot, keyword }) {
  const searchUrl = buildPublicSearchUrl({
    portalKey: source.portalKey,
    sourceUrl: source.url,
    keyword,
  });
  const screenshotPath = buildScreenshotArtifactPath(workspaceRoot, source.portalKey, keyword);
  const resultPath = buildResultArtifactPath(workspaceRoot, source.portalKey, keyword);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    locale: "es-CO",
  });
  const page = await context.newPage();

  try {
    const response = await page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(2500);

    const bodyText = await page.locator("body").innerText().catch(() => "");
    const listings = parsePublicListings(source.portalKey, bodyText);
    const jobs = listings.map((listing) =>
      convertPublicListingToCandidate(source, page.url(), bodyText, listing)
    );

    await fs.mkdir(path.join(workspaceRoot, "results"), { recursive: true });
    await page.screenshot({ path: screenshotPath, fullPage: true });
    await fs.writeFile(
      resultPath,
      JSON.stringify(
        {
          portalKey: source.portalKey,
          sourceId: source.sourceId,
          searchUrl,
          finalUrl: page.url(),
          responseStatus: response?.status() ?? null,
          extractedJobCount: jobs.length,
          screenshotPath,
        },
        null,
        2
      )
    );

    return createAcquireResult(source, {
      status: jobs.length > 0 ? "success" : "no-results",
      note:
        jobs.length > 0
          ? "Live public-board search completed with Playwright."
          : "Live public-board search completed but no matching listings were extracted.",
      jobs,
    });
  } catch (error) {
    return createAcquireResult(source, {
      status: "error",
      note: error instanceof Error ? error.message : String(error),
      jobs: [],
    });
  } finally {
    await context.close();
    await browser.close();
  }
}

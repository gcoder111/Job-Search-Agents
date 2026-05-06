import fs from "node:fs/promises";
import path from "node:path";
import { sourceFiles } from "../config/source-files.js";
import { getPortalAuthStrategy, listValidatedPortalKeys } from "../config/portal-auth-strategies.js";
import { parseMarkdownTables } from "../utils/markdown-table.js";
import { normalizeWhitespace, slugify } from "../utils/normalize-text.js";

const validatedPortalSet = new Set(listValidatedPortalKeys());

function getSourcePath(repoRoot, repoRelativePath) {
  return path.join(repoRoot, repoRelativePath);
}

function inferPortalKey(url) {
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.includes("linkedin.com")) {
    return "linkedin";
  }
  if (lowerUrl.includes("elempleo.com")) {
    return "elempleo";
  }
  if (lowerUrl.includes("computrabajo.com")) {
    return "computrabajo";
  }
  if (lowerUrl.includes("magneto365.com")) {
    return "magneto365";
  }
  if (lowerUrl.includes("michaelpage")) {
    return "michael-page";
  }
  if (lowerUrl.includes("adecco")) {
    return "adecco";
  }

  return null;
}

function inferSearchMode(url, sourceFamily) {
  const portalKey = inferPortalKey(url);

  if (portalKey && validatedPortalSet.has(portalKey)) {
    return "authenticated-browser";
  }

  if (sourceFamily === "platform") {
    return "public-browser";
  }

  return "company-page";
}

function buildSourceDefinition({
  url,
  sourceFamily,
  displayName,
  companyName = null,
  sourceOrigin = null,
}) {
  const portalKey = inferPortalKey(url);
  const searchMode = inferSearchMode(url, sourceFamily);
  const authStrategy = portalKey && validatedPortalSet.has(portalKey)
    ? getPortalAuthStrategy(portalKey)
    : null;
  const sourceId = slugify(
    sourceFamily === "platform"
      ? displayName
      : `${companyName || displayName}-${sourceOrigin || "page"}`
  );

  return {
    sourceId,
    displayName,
    companyName,
    portalKey,
    url: normalizeWhitespace(url),
    sourceFamily,
    sourceOrigin,
    searchMode,
    requiresAuth: Boolean(authStrategy),
    supportsDateFilter: sourceFamily === "platform",
    authStrategyKey: authStrategy?.portalKey ?? null,
  };
}

function extractUrlsFromList(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^https?:\/\//i.test(line));
}

function buildPlatformSources(urls) {
  return urls.map((url) =>
    buildSourceDefinition({
      url,
      sourceFamily: "platform",
      displayName: new URL(url).hostname.replace(/^www\./, ""),
    })
  );
}

function buildCompanySources(markdown) {
  const tables = parseMarkdownTables(markdown);
  const sources = [];

  for (const table of tables) {
    const companyHeader = table.headers[0];
    const officialHeader = table.headers.find((header) =>
      header.toLowerCase().includes("oficial")
    );
    const externalHeader = table.headers.find((header) =>
      header.toLowerCase().includes("externo")
    );

    for (const row of table.rows) {
      const companyName = normalizeWhitespace(row[companyHeader] || "");
      const officialUrl = normalizeWhitespace(row[officialHeader] || "");
      const externalUrl = normalizeWhitespace(row[externalHeader] || "");

      if (officialUrl.startsWith("http")) {
        sources.push(
          buildSourceDefinition({
            url: officialUrl,
            sourceFamily: "company",
            displayName: companyName,
            companyName,
            sourceOrigin: "official",
          })
        );
      }

      if (externalUrl.startsWith("http")) {
        sources.push(
          buildSourceDefinition({
            url: externalUrl,
            sourceFamily: "company",
            displayName: `${companyName} external jobs`,
            companyName,
            sourceOrigin: "external",
          })
        );
      }
    }
  }

  return sources;
}

export async function loadSources({ repoRoot }) {
  const platformSourcePath = getSourcePath(repoRoot, sourceFiles.platformSources);
  const companySourcePath = getSourcePath(repoRoot, sourceFiles.companySources);
  const [platformMarkdown, companyMarkdown] = await Promise.all([
    fs.readFile(platformSourcePath, "utf8"),
    fs.readFile(companySourcePath, "utf8"),
  ]);

  const platformSources = buildPlatformSources(extractUrlsFromList(platformMarkdown));
  const companySources = buildCompanySources(companyMarkdown);

  return {
    platformSourcePath,
    companySourcePath,
    platformSources,
    companySources,
    allSources: [...platformSources, ...companySources],
  };
}

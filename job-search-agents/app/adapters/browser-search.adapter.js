import fs from "node:fs/promises";
import path from "node:path";
import { createAcquireResult } from "./source-adapter.js";
import { sanitizeSearchKeyword } from "../experiments/post-login-search-helpers.js";
import { normalizeForMatch, normalizeWhitespace } from "../utils/normalize-text.js";

function buildAggregateResultPath(workspaceRoot, keyword) {
  const safeKeyword = sanitizeSearchKeyword(keyword) || "keyword";
  return path.join(workspaceRoot, "results", `post-login-search-${safeKeyword}.json`);
}

export function buildPublicSearchUrl({ portalKey, sourceUrl, keyword }) {
  const safeKeyword = encodeURIComponent(keyword);

  if (portalKey === "magneto365") {
    return `${sourceUrl.replace(/\/$/, "")}/${safeKeyword}`;
  }

  if (portalKey === "adecco") {
    return `https://www.adecco.com/es-co/job-search?jobTitle=${safeKeyword}`;
  }

  if (portalKey === "michael-page") {
    return sourceUrl;
  }

  return sourceUrl;
}

function buildTrimmedLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => normalizeWhitespace(line))
    .filter(Boolean);
}

function isNoiseLine(line) {
  return /evaluando solicitudes|solicitud sencilla|promocionado|guardado|antiguos alumnos|contacto trabaja aqui|en mi red|empleo verificado/i.test(
    line
  );
}

function isLocationLine(line) {
  return /bogota|chia|colombia|presencial|hibrido|remoto|en remoto|medellin|neiva|huila|cundinamarca|antioquia|barranquilla|popayan|santander/i.test(
    normalizeForMatch(line)
  );
}

function isRecentPublication(rawValue) {
  const normalized = normalizeForMatch(rawValue);
  return /hace [012] dia|ayer|hoy/.test(normalized);
}

function looksLikeCompanyLine(line) {
  const normalized = normalizeForMatch(line);
  return (
    normalized.includes("empresa confidencial") ||
    normalized.includes("confidencial") ||
    normalized.includes("s.a") ||
    normalized.includes("sas") ||
    normalized.includes("ltda") ||
    normalized.includes("s.a.s") ||
    normalized.includes("corp") ||
    normalized.includes("group") ||
    normalized.includes("grupo") ||
    normalized.includes("redeban") ||
    normalized.includes("adecco") ||
    normalized.includes("falabella") ||
    normalized.includes("liberty")
  );
}

function looksLikePublicationLine(line) {
  return /hace|ayer|hoy/.test(normalizeForMatch(line));
}

function buildCandidateFromListing(result, listing) {
  return {
    sourceId: result.portal,
    title: listing.title,
    company: listing.company,
    url: result.finalUrl,
    description: [
      listing.title,
      listing.company,
      listing.location,
      listing.modality,
      listing.contractType,
      listing.salary,
      listing.publicationDateRaw,
      result.afterSignals?.bodyText || result.textSnippet || "",
    ]
      .filter(Boolean)
      .join("\n"),
    publicationDateRaw: listing.publicationDateRaw,
  };
}

function extractRecentLinkedInSummary(result) {
  const bodyText = result.afterSignals?.bodyText || result.textSnippet || "";
  const lines = buildTrimmedLines(bodyText);

  for (let index = 0; index < lines.length; index += 1) {
    if (!/^Publicado hace\s+/i.test(lines[index])) {
      continue;
    }

    const publicationDateRaw = normalizeWhitespace(lines[index].replace(/^Publicado\s+/i, ""));
    if (!isRecentPublication(publicationDateRaw)) {
      continue;
    }

    let location = "";
    let company = "";
    let title = "";

    for (let pointer = index - 1; pointer >= Math.max(0, index - 6); pointer -= 1) {
      const currentLine = lines[pointer];
      if (!location && isLocationLine(currentLine)) {
        location = currentLine;
        continue;
      }
      if (location && !company && !isNoiseLine(currentLine) && !isLocationLine(currentLine)) {
        company = currentLine;
        continue;
      }
      if (company && !title && !isNoiseLine(currentLine)) {
        title = currentLine.replace(/\s+\(Empleo verificado\)$/i, "");
        break;
      }
    }

    if (!title || !company) {
      continue;
    }

    return {
      sourceId: result.portal,
      title: normalizeWhitespace(title),
      company: normalizeWhitespace(company),
      url: result.finalUrl,
      description: [title, company, location, publicationDateRaw, bodyText]
        .filter(Boolean)
        .join("\n"),
      publicationDateRaw,
    };
  }

  return null;
}

export function parseElempleoListingsFromText(bodyText) {
  const lines = buildTrimmedLines(bodyText);
  const listings = [];

  for (let index = 0; index < lines.length - 6; index += 1) {
    const title = lines[index];
    const company = lines[index + 1];
    const publicationDateRaw = lines[index + 2];
    const salary = lines[index + 3];
    const contractType = lines[index + 4];
    const location = lines[index + 5];
    const modality = lines[index + 6];

    if (
      !title ||
      !company ||
      !looksLikePublicationLine(publicationDateRaw) ||
      !isLocationLine(location)
    ) {
      continue;
    }

    listings.push({
      title,
      company,
      publicationDateRaw,
      salary,
      contractType,
      location,
      modality,
    });
    index += 6;
  }

  return listings;
}

export function parseComputrabajoListingsFromText(bodyText) {
  const lines = buildTrimmedLines(bodyText);
  const listings = [];

  for (let index = 0; index < lines.length - 4; index += 1) {
    const title = lines[index];
    const nextLine = lines[index + 1];
    const company = looksLikeCompanyLine(nextLine) ? nextLine : lines[index + 2];
    const location = company === nextLine ? lines[index + 2] : lines[index + 3];
    const salaryOrDate = company === nextLine ? lines[index + 3] : lines[index + 4];
    const publicationDateRaw = looksLikePublicationLine(salaryOrDate)
      ? salaryOrDate
      : company === nextLine
        ? lines[index + 4]
        : lines[index + 5];

    if (!title || !company || !isLocationLine(location) || !looksLikePublicationLine(publicationDateRaw)) {
      continue;
    }

    listings.push({
      title,
      company,
      location,
      salary: salaryOrDate !== publicationDateRaw ? salaryOrDate : "",
      publicationDateRaw,
      modality: /presencial|remoto/i.test(salaryOrDate) ? salaryOrDate : "",
    });
    index += company === nextLine ? 3 : 4;
  }

  return listings;
}

export function parseMagnetoListingsFromText(bodyText) {
  const lines = buildTrimmedLines(bodyText);
  const listings = [];

  for (let index = 0; index < lines.length - 4; index += 1) {
    const publicationDateRaw = lines[index];
    const title = lines[index + 1];
    const companyAndContract = lines[index + 2];
    const salary = lines[index + 3];
    const location = lines[index + 4];

    if (
      !looksLikePublicationLine(publicationDateRaw) ||
      !companyAndContract.includes("|") ||
      !isLocationLine(location)
    ) {
      continue;
    }

    const [company, contractType] = companyAndContract.split("|").map((value) => value.trim());
    listings.push({
      title,
      company,
      contractType,
      salary,
      location,
      publicationDateRaw,
    });
    index += 4;
  }

  return listings;
}

export function parseAdeccoListingsFromText(bodyText) {
  const lines = buildTrimmedLines(bodyText);
  const listings = [];

  for (let index = 0; index < lines.length - 5; index += 1) {
    const title = lines[index];
    const sector = lines[index + 1];
    const category = lines[index + 2];
    const contractType = lines[index + 3];
    const location = lines[index + 4];
    const publicationDateRaw = lines[index + 5];

    if (!title || !contractType.startsWith("CO_") || !isLocationLine(location)) {
      continue;
    }

    listings.push({
      title,
      company: "Adecco listing",
      sector,
      category,
      contractType,
      location,
      publicationDateRaw,
    });
    index += 5;
  }

  return listings;
}

export function parseMichaelPageListingsFromText(bodyText) {
  const lines = buildTrimmedLines(bodyText);
  const listings = [];

  for (let index = 0; index < lines.length - 3; index += 1) {
    const title = lines[index];
    const location = lines[index + 1];
    const contractType = lines[index + 2];
    const summary = lines[index + 3];

    if (!title || !isLocationLine(location) || !/permanente|temporal|remoto/i.test(normalizeForMatch(contractType))) {
      continue;
    }

    listings.push({
      title,
      company: "Michael Page listing",
      location,
      contractType,
      publicationDateRaw: "",
      summary,
    });
    index += 3;
  }

  return listings;
}

export function extractCachedCandidates(result) {
  if (result.portal === "linkedin") {
    const candidate = extractRecentLinkedInSummary(result);
    return candidate ? [candidate] : [];
  }

  if (result.portal === "elempleo") {
    return parseElempleoListingsFromText(result.afterSignals?.bodyText || "").map((listing) =>
      buildCandidateFromListing(result, listing)
    );
  }

  if (result.portal === "computrabajo") {
    return parseComputrabajoListingsFromText(result.afterSignals?.bodyText || "").map(
      (listing) => buildCandidateFromListing(result, listing)
    );
  }

  return [];
}

function normalizeCachedVerdict(result) {
  if (result.verdict === "search-success") {
    return "success";
  }
  if (result.blockedByAuth) {
    return "blocked";
  }
  if (result.blockedByError) {
    return "error";
  }
  return "no-results";
}

export function createBrowserSearchAdapter({ workspaceRoot, keyword, useCachedResults }) {
  return async function acquireJobsFromBrowser(source) {
    if (!source.portalKey) {
      return createAcquireResult(source, {
        status: "blocked",
        note: "Source has no known portal mapping for browser search.",
      });
    }

    if (!useCachedResults) {
      return createAcquireResult(source, {
        status: "blocked",
        note:
          "Live browser acquisition is intentionally disabled in this implementation. Use cached post-login search results or extend the adapter before the first live run.",
      });
    }

    const aggregateResultPath = buildAggregateResultPath(workspaceRoot, keyword);
    const aggregate = JSON.parse(await fs.readFile(aggregateResultPath, "utf8"));
    const cachedResult = aggregate.results.find((result) => result.portal === source.portalKey);

    if (!cachedResult) {
      return createAcquireResult(source, {
        status: "no-results",
        note: `No cached post-login result was found for portal "${source.portalKey}".`,
      });
    }

    return createAcquireResult(source, {
      status: normalizeCachedVerdict(cachedResult),
      note: "Loaded from cached validated post-login search evidence.",
      jobs: extractCachedCandidates(cachedResult),
    });
  };
}

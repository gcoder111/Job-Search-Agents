import fs from "node:fs/promises";
import path from "node:path";
import { searchProfileRepoRelativePath } from "../config/search-profile.js";

const requiredSectionDefinitions = [
  ["Palabras clave principales para el titulo", "primaryTitleKeywords"],
  ["Palabras clave relacionadas y variantes validas", "relatedTitleKeywords"],
  ["Ubicacion objetivo", "locationSignals"],
  ["Experiencia objetivo", "experienceSignals"],
  ["Formacion objetivo", "educationSignals"],
  ["Modalidad objetivo", "modalitySignals"],
  ["Fecha objetivo de publicacion", "recencySignals"],
];

const optionalSectionDefinitions = [
  ["Terminos que requieren cuidado", "cautionTerms"],
];

function normalizeHeading(value) {
  return value.trim().toLowerCase();
}

function normalizeBulletValue(value) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function dedupe(values) {
  return [...new Set(values)];
}

function collectBulletsByHeading(markdown) {
  const sections = new Map();
  let currentHeading = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const headingMatch = rawLine.match(/^\s{0,3}#{2,6}\s+(.+?)\s*$/);
    if (headingMatch) {
      currentHeading = normalizeHeading(headingMatch[1]);
      if (!sections.has(currentHeading)) {
        sections.set(currentHeading, []);
      }
      continue;
    }

    const bulletMatch = rawLine.match(/^\s*-\s+(.+?)\s*$/);
    if (bulletMatch && currentHeading) {
      sections.get(currentHeading).push(normalizeBulletValue(bulletMatch[1]));
    }
  }

  return sections;
}

function readSectionValues(sections, heading, { required }) {
  const values = dedupe(sections.get(normalizeHeading(heading)) || []).filter(Boolean);

  if (required && values.length === 0) {
    throw new Error(
      `Missing required search profile section: "${heading}".`
    );
  }

  return values;
}

export function parseSearchProfileMarkdown(markdown) {
  const sections = collectBulletsByHeading(markdown);
  const parsedProfile = {};

  for (const [heading, targetKey] of requiredSectionDefinitions) {
    parsedProfile[targetKey] = readSectionValues(sections, heading, { required: true });
  }

  for (const [heading, targetKey] of optionalSectionDefinitions) {
    parsedProfile[targetKey] = readSectionValues(sections, heading, { required: false });
  }

  return {
    ...parsedProfile,
    titleKeywords: dedupe([
      ...parsedProfile.primaryTitleKeywords,
      ...parsedProfile.relatedTitleKeywords,
    ]),
  };
}

export function buildSearchProfilePath(repoRoot) {
  return path.join(repoRoot, searchProfileRepoRelativePath);
}

export async function loadSearchProfile({ repoRoot }) {
  const documentPath = buildSearchProfilePath(repoRoot);
  const markdown = await fs.readFile(documentPath, "utf8");

  return {
    documentPath,
    ...parseSearchProfileMarkdown(markdown),
  };
}

export function resolveRequestedSearchKeyword(requestedKeyword, profile) {
  const normalizedRequestedKeyword = requestedKeyword?.trim();
  if (normalizedRequestedKeyword) {
    return normalizedRequestedKeyword;
  }

  const fallbackKeyword = profile?.primaryTitleKeywords?.[0];
  if (fallbackKeyword) {
    return fallbackKeyword;
  }

  throw new Error(
    "Unable to resolve a search keyword because neither an explicit keyword nor primary profile keywords were provided."
  );
}

export function resolveAllSearchKeywords(profile) {
  const allKeywords = [
    ...(profile?.primaryTitleKeywords || []),
    ...(profile?.relatedTitleKeywords || []),
  ]
    .map((keyword) => keyword?.trim())
    .filter(Boolean);

  return dedupe(allKeywords);
}

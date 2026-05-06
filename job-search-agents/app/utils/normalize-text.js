export function repairCommonMojibake(value) {
  const input = String(value ?? "");

  if (!/[ÃÂâ€]/.test(input)) {
    return input;
  }

  try {
    const repaired = Buffer.from(input, "latin1").toString("utf8");
    return repaired;
  } catch {
    return input;
  }
}

export function normalizeWhitespace(value) {
  return repairCommonMojibake(value).replace(/\s+/g, " ").trim();
}

export function stripAccents(value) {
  return normalizeWhitespace(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function normalizeForMatch(value) {
  return stripAccents(value).toLowerCase();
}

export function slugify(value) {
  return normalizeForMatch(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function canonicalizeUrl(value) {
  try {
    const url = new URL(value);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|trk|ref$|duplicate$)/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    if (url.pathname.length > 1) {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }
    return url.toString();
  } catch {
    return normalizeWhitespace(value);
  }
}

export function createJobFingerprint({ title = "", company = "", publicationDateIso = "" }) {
  return [
    normalizeForMatch(title),
    normalizeForMatch(company),
    normalizeForMatch(publicationDateIso),
  ].join("|");
}

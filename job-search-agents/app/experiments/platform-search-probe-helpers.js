import path from "node:path";

export function buildScreenshotPath(rootDir, slug) {
  return path.join(rootDir, "results", `${slug}.png`);
}

export function buildResultPath(rootDir, slug) {
  return path.join(rootDir, "results", `${slug}.json`);
}

export function classifyPortalProbe({
  blockedByAuth,
  blockedByError,
  searchInputFound,
  searchSubmitted,
  resultsSignalFound,
}) {
  if (blockedByAuth) {
    return "auth-blocked";
  }

  if (blockedByError) {
    return "error-blocked";
  }

  if (searchInputFound && searchSubmitted && resultsSignalFound) {
    return "search-success";
  }

  if (!searchInputFound) {
    return "search-unavailable";
  }

  return "search-inconclusive";
}

export function isSearchInputCandidate({
  type = "",
  name = "",
  id = "",
  placeholder = "",
  ariaLabel = "",
}) {
  const haystack = [type, name, id, placeholder, ariaLabel].join(" ").toLowerCase();

  if (
    haystack.includes("password") ||
    haystack.includes("email") ||
    haystack.includes("correo") ||
    haystack.includes("telefono") ||
    haystack.includes("phone") ||
    haystack.includes("session_key") ||
    haystack.includes("username") ||
    haystack.includes("usuario")
  ) {
    return false;
  }

  return true;
}

export function slugFromUrl(rawUrl) {
  const url = new URL(rawUrl);
  const host = url.hostname.toLowerCase();

  if (host.includes("linkedin")) return "linkedin-jobs";
  if (host.includes("magneto365")) return "magneto365";
  if (host.includes("computrabajo")) return "computrabajo";
  if (host.includes("adecco")) return "adecco";
  if (host.includes("michaelpage")) return "michael-page";
  if (host.includes("elempleo")) return "elempleo";

  return host.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function parsePlatformUrls(fileContents) {
  return fileContents
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("http://") || line.startsWith("https://"));
}

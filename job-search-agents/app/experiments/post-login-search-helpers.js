import path from "node:path";

export function sanitizeSearchKeyword(keyword = "") {
  return String(keyword)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildPostLoginSearchPaths(rootDir, portalKey, keyword) {
  const safeKeyword = sanitizeSearchKeyword(keyword) || "keyword";

  return {
    resultPath: path.join(
      rootDir,
      "results",
      `${portalKey}-post-login-search-${safeKeyword}.json`
    ),
    screenshotPath: path.join(
      rootDir,
      "results",
      `${portalKey}-post-login-search-${safeKeyword}.png`
    ),
  };
}

export function buildPostLoginSearchAggregatePath(rootDir, keyword) {
  const safeKeyword = sanitizeSearchKeyword(keyword) || "keyword";
  return path.join(rootDir, "results", `post-login-search-${safeKeyword}.json`);
}

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { acquireFromGenericBoard } from "../adapters/generic-board.adapter.js";
import { extractCachedCandidates } from "../adapters/browser-search.adapter.js";
import { loadSources } from "../services/load-sources.service.js";
import {
  loadSearchProfile,
  resolveAllSearchKeywords,
  resolveRequestedSearchKeyword,
} from "../services/load-search-profile.js";
import { runPortalSearch } from "./post-login-search.js";

function parseArgs(argv) {
  const positional = [];
  const flags = new Set();
  const values = new Map();

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token.startsWith("--")) {
      const [rawKey, rawValue] = token.slice(2).split("=", 2);
      if (rawValue === undefined) {
        const nextToken = argv[index + 1];
        if (nextToken && !nextToken.startsWith("--")) {
          values.set(rawKey, nextToken);
          index += 1;
        } else {
          flags.add(token);
        }
      } else {
        values.set(rawKey, rawValue);
      }
    } else {
      positional.push(token);
    }
  }

  return {
    keyword: positional[0],
    flags,
    values,
  };
}

function sanitizeFileSegment(value) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
}

function buildBatchArtifactPath(workspaceRoot, keywordLabel) {
  return path.join(
    workspaceRoot,
    "results",
    `platform-keyword-batch-${sanitizeFileSegment(keywordLabel)}.json`
  );
}

function buildRunId(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, "-");
}

function buildAggregatePayload({
  runId,
  sourceCatalog,
  profile,
  flags,
  keywordList,
  allKeywordRuns,
}) {
  return {
    runId,
    ranAt: new Date().toISOString(),
    platformSourcePath: sourceCatalog.platformSourcePath,
    searchProfilePath: profile.documentPath,
    keywordMode: flags.has("--all-profile-keywords") ? "all-profile-keywords" : "single-keyword",
    keywords: keywordList,
    totalPlatformSources: sourceCatalog.platformSources.length,
    completedKeywordCount: allKeywordRuns.length,
    keywordRuns: allKeywordRuns,
  };
}

function buildKeywordList(requestedKeyword, profile, flags) {
  if (flags.has("--all-profile-keywords")) {
    return resolveAllSearchKeywords(profile);
  }

  return [resolveRequestedSearchKeyword(requestedKeyword, profile)];
}

function buildKeywordSummary(keyword, portalResults) {
  const sourceStatuses = [];
  const jobs = [];

  for (const portalResult of portalResults) {
    sourceStatuses.push({
      sourceId: portalResult.source.sourceId,
      displayName: portalResult.source.displayName,
      portalKey: portalResult.source.portalKey,
      sourceFamily: portalResult.source.sourceFamily,
      searchMode: portalResult.source.searchMode,
      status: portalResult.status,
      note: portalResult.note,
      keyword,
      jobCount: portalResult.jobs.length,
    });

    for (const job of portalResult.jobs) {
      jobs.push(job);
    }
  }

  return {
    keyword,
    sourceStatuses,
    jobs,
  };
}

async function withTimeout(work, timeoutMs, label) {
  let timer;

  try {
    return await Promise.race([
      work(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Timed out after ${timeoutMs}ms while processing ${label}.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function acquireJobsForSource(workspaceRoot, source, keyword, flags, timeoutMs) {
  const label = `${source.portalKey || source.sourceId} for keyword "${keyword}"`;

  try {
    return await withTimeout(async () => {
  if (source.searchMode === "authenticated-browser") {
    const result = await runPortalSearch(workspaceRoot, source.portalKey, keyword, flags);
    const status =
      result.verdict === "search-success"
        ? "success"
        : result.blockedByAuth
          ? "blocked"
          : result.blockedByError
            ? "error"
            : "no-results";

    return {
      source,
      status,
      note: `Authenticated browser search completed with verdict "${result.verdict}".`,
      rawResult: result,
      jobs: extractCachedCandidates(result),
    };
  }

  if (source.searchMode === "public-browser") {
    const result = await acquireFromGenericBoard(source, { workspaceRoot, keyword });

    return {
      source,
      status: result.sourceStatus?.status || "no-results",
      note: result.sourceStatus?.note || "",
      rawResult: result,
      jobs: result.jobs || [],
    };
  }

  return {
    source,
    status: "blocked",
    note: `Unsupported search mode "${source.searchMode}" for platform keyword batch execution.`,
    rawResult: null,
    jobs: [],
  };
    }, timeoutMs, label);
  } catch (error) {
    return {
      source,
      status: "error",
      note: error instanceof Error ? error.message : String(error),
      rawResult: null,
      jobs: [],
    };
  }
}

export async function main(argv = process.argv.slice(2)) {
  const { keyword: requestedKeyword, flags, values } = parseArgs(argv);
  const workspaceRoot = path.resolve(path.join(import.meta.dirname, "..", ".."));
  const repoRoot = path.resolve(workspaceRoot, "..");
  const profile = await loadSearchProfile({ repoRoot });
  const keywordList = buildKeywordList(requestedKeyword, profile, flags);
  const sourceCatalog = await loadSources({ repoRoot });
  const platformSources = sourceCatalog.platformSources;
  const allKeywordRuns = [];
  const timeoutMs = Number.parseInt(values.get("timeout-ms") || "", 10) || 120000;
  const runId = buildRunId();
  const artifactPath = buildBatchArtifactPath(
    workspaceRoot,
    keywordList.length === 1 ? keywordList[0] : `${runId}-all-profile-keywords`
  );

  await fs.mkdir(path.join(workspaceRoot, "results"), { recursive: true });

  for (const keyword of keywordList) {
    const portalResults = [];

    for (const source of platformSources) {
      portalResults.push(
        await acquireJobsForSource(workspaceRoot, source, keyword, flags, timeoutMs)
      );
    }

    allKeywordRuns.push(buildKeywordSummary(keyword, portalResults));
    await fs.writeFile(
      artifactPath,
      JSON.stringify(
        buildAggregatePayload({
          runId,
          sourceCatalog,
          profile,
          flags,
          keywordList,
          allKeywordRuns,
        }),
        null,
        2
      )
    );
  }

  const aggregate = buildAggregatePayload({
    runId,
    sourceCatalog,
    profile,
    flags,
    keywordList,
    allKeywordRuns,
  });

  await fs.writeFile(artifactPath, JSON.stringify(aggregate, null, 2));
  console.log(JSON.stringify({ artifactPath, aggregate }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

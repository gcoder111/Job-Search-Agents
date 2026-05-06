import path from "node:path";
import { fileURLToPath } from "node:url";
import { createBrowserSearchAdapter } from "./adapters/browser-search.adapter.js";
import { acquireFromAtsPage } from "./adapters/ats-page.adapter.js";
import { acquireFromFirecrawl } from "./adapters/firecrawl-extract.adapter.js";
import { acquireFromGenericBoard } from "./adapters/generic-board.adapter.js";
import { selectPilotSources } from "./config/pilot-source-selection.js";
import { loadSources } from "./services/load-sources.service.js";
import {
  loadSearchProfile,
  resolveRequestedSearchKeyword,
} from "./services/load-search-profile.js";
import { orchestrateSearch } from "./services/orchestrate-search.service.js";
import { writeJobSearchArtifacts } from "./services/report-writer.service.js";

function parseArgs(argv) {
  const flags = new Set();
  const values = new Map();

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      continue;
    }

    const [rawKey, rawValue] = token.slice(2).split("=", 2);
    if (rawValue === undefined) {
      const nextToken = argv[index + 1];
      if (nextToken && !nextToken.startsWith("--")) {
        values.set(rawKey, nextToken);
        index += 1;
      } else {
        flags.add(rawKey);
      }
    } else {
      values.set(rawKey, rawValue);
    }
  }

  return { flags, values };
}

function resolveWorkspaceRoot() {
  const currentFilePath = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFilePath), "..");
}

function resolveRepoRoot(workspaceRoot) {
  return path.resolve(workspaceRoot, "..");
}

function resolveAcquireJobs({ workspaceRoot, keyword, useCachedResults }) {
  const browserAdapter = createBrowserSearchAdapter({
    workspaceRoot,
    keyword,
    useCachedResults,
  });

  return async (source) => {
    if (source.searchMode === "authenticated-browser") {
      return browserAdapter(source);
    }
    if (source.searchMode === "public-browser") {
      return acquireFromGenericBoard(source, { workspaceRoot, keyword });
    }
    if (source.searchMode === "company-page") {
      return acquireFromAtsPage(source);
    }
    return acquireFromFirecrawl(source);
  };
}

function buildRunId(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, "-");
}

const workspaceRoot = resolveWorkspaceRoot();
const repoRoot = resolveRepoRoot(workspaceRoot);
const { flags, values } = parseArgs(process.argv.slice(2));
const profile = await loadSearchProfile({ repoRoot });
const keyword = resolveRequestedSearchKeyword(values.get("keyword"), profile);
const sourceCatalog = await loadSources({ repoRoot });
const pilotSources = selectPilotSources(sourceCatalog.allSources);
const maxSources = Number.parseInt(values.get("max-sources") || "", 10);
const selectedSources = Number.isFinite(maxSources)
  ? pilotSources.slice(0, maxSources)
  : pilotSources;
const useCachedResults =
  flags.has("cached") ||
  process.env.JOB_SEARCH_USE_CACHED_RESULTS === "1" ||
  process.env.JOB_SEARCH_USE_CACHED_RESULTS === "true";

const runSummary = await orchestrateSearch({
  sources: selectedSources,
  profile,
  now: new Date(),
  acquireJobs: resolveAcquireJobs({ workspaceRoot, keyword, useCachedResults }),
});

const runRecord = {
  runId: buildRunId(),
  keyword,
  selectedSourceCount: selectedSources.length,
  selectedJobs: runSummary.selectedJobs,
  discardedJobs: runSummary.discardedJobs,
  sourceStatuses: runSummary.sourceStatuses,
};

const artifactPaths = await writeJobSearchArtifacts({
  workspaceRoot,
  runRecord,
});

console.log(
  JSON.stringify(
    {
      keyword,
      selectedSourceCount: selectedSources.length,
      matchedJobs: runSummary.selectedJobs.length,
      blockedSources: runSummary.sourceStatuses.filter((status) => status.status === "blocked")
        .length,
      markdownPath: artifactPaths.markdownPath,
      jsonPath: artifactPaths.jsonPath,
      usedCachedResults: useCachedResults,
    },
    null,
    2
  )
);

import { dedupeScoredJobs } from "./dedupe-jobs.service.js";
import { filterCandidateJobs } from "./filter-jobs.service.js";
import { scoreCandidateJobs } from "./score-jobs.service.js";

export async function orchestrateSearch({
  sources,
  profile,
  now,
  acquireJobs,
}) {
  const sourceStatuses = [];
  const candidateJobs = [];

  for (const source of sources) {
    try {
      const result = await acquireJobs(source);
      sourceStatuses.push({
        sourceId: source.sourceId,
        displayName: source.displayName,
        status: result.sourceStatus?.status || "success",
        note: result.sourceStatus?.note || "",
      });
      candidateJobs.push(...(result.jobs || []));
    } catch (error) {
      sourceStatuses.push({
        sourceId: source.sourceId,
        displayName: source.displayName,
        status: "error",
        note: error.message,
      });
    }
  }

  const filtered = filterCandidateJobs({ jobs: candidateJobs, profile, now });
  const scoredJobs = scoreCandidateJobs({ jobs: filtered.keptJobs });
  const selectedJobs = dedupeScoredJobs({ jobs: scoredJobs });

  return {
    sourceStatuses,
    candidateJobs,
    discardedJobs: filtered.discardedJobs,
    selectedJobs,
  };
}

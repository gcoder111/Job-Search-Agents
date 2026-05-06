import { priorityThresholds, scoringWeights } from "../config/search-profile.js";

function buildScoreBreakdown(job) {
  const titleCount = job.matchedSignals.title.length;

  return {
    titleMatch:
      titleCount === 0
        ? 0
        : scoringWeights.titleBase +
          Math.max(0, titleCount - 1) * scoringWeights.titleAdditional,
    locationMatch: job.matchedSignals.location.length > 0 ? scoringWeights.location : 0,
    experienceMatch:
      job.matchedSignals.experience.length > 0 ? scoringWeights.experience : 0,
    educationMatch:
      job.matchedSignals.education.length > 0 ? scoringWeights.education : 0,
    modalityMatch: job.matchedSignals.modality.length > 0 ? scoringWeights.modality : 0,
    recencyMatch: job.matchedSignals.recency.length > 0 ? scoringWeights.recency : 0,
  };
}

function resolvePriority(score) {
  if (score >= priorityThresholds.high) {
    return "high";
  }
  if (score >= priorityThresholds.medium) {
    return "medium";
  }
  return "low";
}

export function scoreCandidateJobs({ jobs }) {
  return jobs.map((job) => {
    const scoreBreakdown = buildScoreBreakdown(job);
    const score = Object.values(scoreBreakdown).reduce((sum, value) => sum + value, 0);

    return {
      ...job,
      scoreBreakdown,
      score,
      priority: resolvePriority(score),
    };
  });
}

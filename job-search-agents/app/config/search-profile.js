import path from "node:path";

export const searchProfileRepoRelativePath = path.join(
  "docs",
  "references",
  "job-search-profile.md"
);

export const scoringWeights = {
  titleBase: 6,
  titleAdditional: 1,
  location: 3,
  experience: 2,
  education: 2,
  modality: 1,
  recency: 1,
};

export const priorityThresholds = {
  high: 14,
  medium: 10,
};

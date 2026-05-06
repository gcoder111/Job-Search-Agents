import { canonicalizeUrl, createJobFingerprint } from "../utils/normalize-text.js";

function mergeJobs(existingJob, nextJob) {
  const preferred = (existingJob.score ?? 0) >= (nextJob.score ?? 0) ? existingJob : nextJob;
  const mergedSourceIds = new Set([
    ...(existingJob.sourceIds || [existingJob.sourceId].filter(Boolean)),
    ...(nextJob.sourceIds || [nextJob.sourceId].filter(Boolean)),
  ]);

  return {
    ...preferred,
    sourceIds: [...mergedSourceIds].sort(),
  };
}

export function dedupeScoredJobs({ jobs }) {
  const byUrl = new Map();
  const byFingerprint = new Map();

  for (const job of jobs) {
    const canonicalUrl = canonicalizeUrl(job.url);
    const fingerprint = createJobFingerprint(job);
    const existingUrlJob = byUrl.get(canonicalUrl);
    const existingFingerprintJob = byFingerprint.get(fingerprint);

    if (existingUrlJob) {
      const merged = mergeJobs(existingUrlJob, job);
      byUrl.set(canonicalUrl, merged);
      byFingerprint.set(createJobFingerprint(merged), merged);
      continue;
    }

    if (existingFingerprintJob) {
      const merged = mergeJobs(existingFingerprintJob, job);
      byFingerprint.set(fingerprint, merged);
      byUrl.set(canonicalizeUrl(merged.url), merged);
      continue;
    }

    const initializedJob = {
      ...job,
      url: canonicalUrl,
      sourceIds: [job.sourceId].filter(Boolean),
    };
    byUrl.set(canonicalUrl, initializedJob);
    byFingerprint.set(fingerprint, initializedJob);
  }

  return [...new Set(byUrl.values())].sort((left, right) => (right.score ?? 0) - (left.score ?? 0));
}

import { normalizePublicationDate } from "../utils/normalize-date.js";
import { normalizeForMatch } from "../utils/normalize-text.js";

function findMatches(text, keywords) {
  return keywords.filter((keyword) => text.includes(normalizeForMatch(keyword)));
}

export function filterCandidateJobs({ jobs, profile, now }) {
  const keptJobs = [];
  const discardedJobs = [];

  for (const job of jobs) {
    const normalizedTitle = normalizeForMatch(job.title);
    const normalizedDescription = normalizeForMatch(job.description);
    const titleMatches = findMatches(normalizedTitle, profile.titleKeywords);

    if (titleMatches.length === 0) {
      discardedJobs.push({ ...job, discardReason: "missing-title-keywords" });
      continue;
    }

    const publicationDate = normalizePublicationDate(job.publicationDateRaw, { now });
    if (!publicationDate.isRecent) {
      discardedJobs.push({
        ...job,
        discardReason: "stale-publication-date",
        publicationDateIso: publicationDate.publicationDateIso,
        publicationDateLabel: publicationDate.publicationDateLabel,
      });
      continue;
    }

    const matchedSignals = {
      title: titleMatches,
      location: findMatches(normalizedDescription, profile.locationSignals),
      experience: findMatches(normalizedDescription, profile.experienceSignals),
      education: findMatches(normalizedDescription, profile.educationSignals),
      modality: findMatches(normalizedDescription, profile.modalitySignals),
      recency: [publicationDate.publicationDateLabel || job.publicationDateRaw].filter(Boolean),
    };

    const usefulSignalCount =
      matchedSignals.location.length +
      matchedSignals.experience.length +
      matchedSignals.education.length +
      matchedSignals.modality.length;

    if (usefulSignalCount === 0) {
      discardedJobs.push({
        ...job,
        discardReason: "missing-description-signals",
        publicationDateIso: publicationDate.publicationDateIso,
        publicationDateLabel: publicationDate.publicationDateLabel,
      });
      continue;
    }

    keptJobs.push({
      ...job,
      matchedSignals,
      publicationDateIso: publicationDate.publicationDateIso,
      publicationDateLabel: publicationDate.publicationDateLabel,
    });
  }

  return { keptJobs, discardedJobs };
}

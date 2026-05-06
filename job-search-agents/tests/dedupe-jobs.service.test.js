import test from "node:test";
import assert from "node:assert/strict";
import { dedupeScoredJobs } from "../app/services/dedupe-jobs.service.js";

test("dedupeScoredJobs collapses canonical-url duplicates while preserving source provenance", () => {
  const dedupedJobs = dedupeScoredJobs({
    jobs: [
      {
        title: "Analista de Compliance",
        company: "X-Cargo",
        url: "https://example.com/job?id=1&utm_source=linkedin",
        publicationDateIso: "2026-05-03",
        score: 14,
        sourceId: "linkedin",
      },
      {
        title: "Analista de Compliance",
        company: "X-Cargo",
        url: "https://example.com/job?id=1&utm_source=elempleo",
        publicationDateIso: "2026-05-03",
        score: 12,
        sourceId: "elempleo",
      },
    ],
  });

  assert.equal(dedupedJobs.length, 1);
  assert.deepEqual(dedupedJobs[0].sourceIds.sort(), ["elempleo", "linkedin"]);
});

test("dedupeScoredJobs falls back to a company-title-date fingerprint when URLs differ", () => {
  const dedupedJobs = dedupeScoredJobs({
    jobs: [
      {
        title: "Oficial de Cumplimiento",
        company: "Empresa Confidencial",
        url: "https://board-a.example.com/job-77",
        publicationDateIso: "2026-05-03",
        score: 15,
        sourceId: "linkedin",
      },
      {
        title: "Oficial de Cumplimiento",
        company: "Empresa Confidencial",
        url: "https://board-b.example.com/vacante-99",
        publicationDateIso: "2026-05-03",
        score: 13,
        sourceId: "computrabajo",
      },
    ],
  });

  assert.equal(dedupedJobs.length, 1);
});

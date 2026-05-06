import test from "node:test";
import assert from "node:assert/strict";
import { filterCandidateJobs } from "../app/services/filter-jobs.service.js";

const profile = {
  primaryTitleKeywords: ["compliance", "riesgo"],
  relatedTitleKeywords: ["sarlaft", "due diligence"],
  titleKeywords: ["compliance", "riesgo", "sarlaft", "due diligence"],
  locationSignals: ["bogota", "chia"],
  experienceSignals: ["1 ano", "2 anos", "3 anos", "4 anos"],
  educationSignals: ["ingenieria industrial", "administracion"],
  modalitySignals: ["hibrido", "presencial"],
  recencySignals: ["hoy", "ayer", "hace 2 dias"],
  cautionTerms: ["analyst"],
};

test("filterCandidateJobs keeps recent jobs with title match and useful description signals", () => {
  const filtered = filterCandidateJobs({
    jobs: [
      {
        sourceId: "linkedin",
        title: "Analista de Riesgos y Cumplimiento",
        company: "Falabella",
        url: "https://example.com/job-1",
        description:
          "Bogota. Profesional en ingenieria industrial. Modalidad hibrido. Requiere 2 anos de experiencia.",
        publicationDateRaw: "hace 1 dia",
      },
    ],
    profile,
    now: "2026-05-04T12:00:00.000Z",
  });

  assert.equal(filtered.keptJobs.length, 1);
  assert.equal(filtered.discardedJobs.length, 0);
  assert.deepEqual(filtered.keptJobs[0].matchedSignals.location, ["bogota"]);
});

test("filterCandidateJobs discards jobs with title match but no useful description signals", () => {
  const filtered = filterCandidateJobs({
    jobs: [
      {
        sourceId: "linkedin",
        title: "Analista de Riesgo",
        url: "https://example.com/job-2",
        description: "Rol transversal para operaciones internas.",
        publicationDateRaw: "hace 1 dia",
      },
    ],
    profile,
    now: "2026-05-04T12:00:00.000Z",
  });

  assert.equal(filtered.keptJobs.length, 0);
  assert.equal(filtered.discardedJobs[0].discardReason, "missing-description-signals");
});

test("filterCandidateJobs discards stale jobs outside the recency window", () => {
  const filtered = filterCandidateJobs({
    jobs: [
      {
        sourceId: "linkedin",
        title: "Analista de Riesgo",
        url: "https://example.com/job-3",
        description: "Bogota presencial. Administracion. 3 anos de experiencia.",
        publicationDateRaw: "hace 5 dias",
      },
    ],
    profile,
    now: "2026-05-04T12:00:00.000Z",
  });

  assert.equal(filtered.keptJobs.length, 0);
  assert.equal(filtered.discardedJobs[0].discardReason, "stale-publication-date");
});

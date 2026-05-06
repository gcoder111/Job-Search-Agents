import test from "node:test";
import assert from "node:assert/strict";
import { orchestrateSearch } from "../app/services/orchestrate-search.service.js";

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

test("orchestrateSearch merges adapter results, filters candidates, and keeps blocked sources in the run summary", async () => {
  const runSummary = await orchestrateSearch({
    sources: [
      {
        sourceId: "linkedin",
        displayName: "LinkedIn Jobs",
        sourceFamily: "platform",
        searchMode: "authenticated-browser",
      },
      {
        sourceId: "magneto",
        displayName: "Magneto 365",
        sourceFamily: "platform",
        searchMode: "public-browser",
      },
    ],
    profile,
    now: "2026-05-04T12:00:00.000Z",
    acquireJobs: async (source) => {
      if (source.sourceId === "linkedin") {
        return {
          sourceStatus: {
            sourceId: "linkedin",
            displayName: "LinkedIn Jobs",
            status: "success",
          },
          jobs: [
            {
              sourceId: "linkedin",
              title: "Analista de Riesgos y Cumplimiento",
              company: "Falabella",
              url: "https://example.com/job-1",
              description:
                "Bogota. Ingenieria industrial. Hibrido. Requiere 2 anos de experiencia.",
              publicationDateRaw: "hace 1 dia",
            },
            {
              sourceId: "linkedin",
              title: "Analista de Riesgos y Cumplimiento",
              company: "Falabella",
              url: "https://example.com/job-1?duplicate=1",
              description:
                "Bogota. Ingenieria industrial. Hibrido. Requiere 2 anos de experiencia.",
              publicationDateRaw: "hace 1 dia",
            },
          ],
        };
      }

      return {
        sourceStatus: {
          sourceId: source.sourceId,
          displayName: source.displayName,
          status: "blocked",
          note: "Search flow not implemented yet.",
        },
        jobs: [],
      };
    },
  });

  assert.equal(runSummary.selectedJobs.length, 1);
  assert.equal(runSummary.selectedJobs[0].priority, "high");
  assert.equal(runSummary.sourceStatuses.length, 2);
  assert.equal(
    runSummary.sourceStatuses.find((status) => status.sourceId === "magneto").status,
    "blocked"
  );
});

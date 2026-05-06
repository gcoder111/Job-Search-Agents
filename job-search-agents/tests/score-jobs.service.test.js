import test from "node:test";
import assert from "node:assert/strict";
import { scoreCandidateJobs } from "../app/services/score-jobs.service.js";

test("scoreCandidateJobs promotes strong matches to high priority with an explainable breakdown", () => {
  const scoredJobs = scoreCandidateJobs({
    jobs: [
      {
        title: "Analista de Riesgos y Cumplimiento",
        matchedSignals: {
          title: ["riesgo", "cumplimiento"],
          location: ["bogota"],
          experience: ["2 anos"],
          education: ["ingenieria industrial"],
          modality: ["hibrido"],
          recency: ["hace 1 dia"],
        },
      },
    ],
  });

  assert.equal(scoredJobs[0].priority, "high");
  assert.ok(scoredJobs[0].score > 0);
  assert.ok(scoredJobs[0].scoreBreakdown.titleMatch > scoredJobs[0].scoreBreakdown.locationMatch);
});

test("scoreCandidateJobs keeps weaker but valid matches in low priority", () => {
  const scoredJobs = scoreCandidateJobs({
    jobs: [
      {
        title: "Analista de Riesgo",
        matchedSignals: {
          title: ["riesgo"],
          location: [],
          experience: [],
          education: [],
          modality: ["presencial"],
          recency: ["ayer"],
        },
      },
    ],
  });

  assert.equal(scoredJobs[0].priority, "low");
});

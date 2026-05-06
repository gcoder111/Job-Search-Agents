import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  writeJobSearchArtifacts,
  writeMarkdownReport,
} from "../app/services/report-writer.service.js";

test("writeMarkdownReport renders the requested columns and blocked-source section", async () => {
  const outputRoot = await fs.mkdtemp(
    path.join(os.tmpdir(), "job-search-agents-report-")
  );
  const reportPath = path.join(outputRoot, "main", "job_postings_to_check.md");
  await fs.mkdir(path.dirname(reportPath), { recursive: true });

  await writeMarkdownReport({
    reportPath,
    jobs: [
      {
        title: "Analista de Riesgos y Cumplimiento",
        url: "https://example.com/job-1",
        priority: "high",
        publicationDateLabel: "hace 1 dia",
      },
    ],
    sourceStatuses: [
      {
        sourceId: "magneto365",
        displayName: "Magneto 365",
        status: "blocked",
        note: "Search flow not implemented yet.",
      },
    ],
  });

  const report = await fs.readFile(reportPath, "utf8");

  assert.match(report, /\| URL \| Titulo \| Fecha \| Prioridad \|/i);
  assert.match(report, /Analista de Riesgos y Cumplimiento/);
  assert.match(report, /Fuentes bloqueadas o no disponibles/i);
});

test("writeJobSearchArtifacts emits a JSON sidecar aligned with the markdown report", async () => {
  const outputRoot = await fs.mkdtemp(
    path.join(os.tmpdir(), "job-search-agents-artifacts-")
  );

  const artifactPaths = await writeJobSearchArtifacts({
    workspaceRoot: outputRoot,
    runRecord: {
      runId: "2026-05-04T10-00-00-000Z",
      selectedJobs: [
        {
          title: "Gerente de Cumplimiento",
          url: "https://example.com/job-2",
          priority: "medium",
          publicationDateLabel: "ayer",
        },
      ],
      sourceStatuses: [],
    },
  });

  const sidecar = JSON.parse(await fs.readFile(artifactPaths.jsonPath, "utf8"));

  assert.equal(sidecar.selectedJobs[0].priority, "medium");
  assert.ok(artifactPaths.markdownPath.endsWith(path.join("main", "job_postings_to_check.md")));
});

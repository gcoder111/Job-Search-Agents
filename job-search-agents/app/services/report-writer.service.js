import fs from "node:fs/promises";
import path from "node:path";
import { renderMarkdownTable } from "../utils/markdown-table.js";
import { writeRunArtifacts } from "./run-state.service.js";

const priorityRank = { high: 0, medium: 1, low: 2 };

async function writeAtomically(targetPath, content) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.tmp`;
  await fs.writeFile(tempPath, content, "utf8");
  await fs.rename(tempPath, targetPath);
}

function buildReportMarkdown({ jobs, sourceStatuses }) {
  const sections = ["# Job Postings To Check", ""];

  if (jobs.length === 0) {
    sections.push("No se encontraron vacantes relevantes en esta ejecucion.");
  } else {
    const table = renderMarkdownTable(
      ["URL", "Titulo", "Fecha", "Prioridad"],
      jobs
        .slice()
        .sort((left, right) => {
          const priorityDelta = priorityRank[left.priority] - priorityRank[right.priority];
          if (priorityDelta !== 0) {
            return priorityDelta;
          }
          return (right.score ?? 0) - (left.score ?? 0);
        })
        .map((job) => [
          job.url,
          job.title,
          job.publicationDateLabel || "",
          job.priority,
        ])
    );
    sections.push(table);
  }

  const blockedSources = sourceStatuses.filter((status) =>
    ["blocked", "error"].includes(status.status)
  );
  if (blockedSources.length > 0) {
    sections.push("", "## Fuentes bloqueadas o no disponibles", "");
    const blockedTable = renderMarkdownTable(
      ["Fuente", "Estado", "Nota"],
      blockedSources.map((status) => [
        status.displayName || status.sourceId,
        status.status,
        status.note || "",
      ])
    );
    sections.push(blockedTable);
  }

  return `${sections.join("\n")}\n`;
}

export async function writeMarkdownReport({ reportPath, jobs, sourceStatuses }) {
  const markdown = buildReportMarkdown({ jobs, sourceStatuses });
  await writeAtomically(reportPath, markdown);
  return reportPath;
}

export async function writeJobSearchArtifacts({ workspaceRoot, runRecord }) {
  const markdownPath = path.join(workspaceRoot, "..", "main", "job_postings_to_check.md");
  const { runJsonPath } = await writeRunArtifacts({ workspaceRoot, runRecord });

  await writeMarkdownReport({
    reportPath: markdownPath,
    jobs: runRecord.selectedJobs,
    sourceStatuses: runRecord.sourceStatuses,
  });

  return {
    markdownPath,
    jsonPath: runJsonPath,
  };
}

import fs from "node:fs/promises";
import path from "node:path";
import { resolveWorkspacePaths } from "./auth-state.service.js";

async function writeAtomically(targetPath, content) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.tmp`;
  await fs.writeFile(tempPath, content, "utf8");
  await fs.rename(tempPath, targetPath);
}

export function buildRunArtifactPaths(workspaceRoot, runId) {
  const workspacePaths = resolveWorkspacePaths(workspaceRoot);

  return {
    runJsonPath: path.join(workspacePaths.runsDir, `${runId}.json`),
    latestJsonPath: path.join(workspacePaths.runsDir, "latest.json"),
  };
}

export async function writeRunArtifacts({ workspaceRoot, runRecord }) {
  const artifactPaths = buildRunArtifactPaths(workspaceRoot, runRecord.runId);
  const serialized = JSON.stringify(runRecord, null, 2);

  await writeAtomically(artifactPaths.runJsonPath, serialized);
  await writeAtomically(artifactPaths.latestJsonPath, serialized);

  return artifactPaths;
}

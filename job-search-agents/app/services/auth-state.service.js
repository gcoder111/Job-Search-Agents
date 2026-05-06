import fs from "node:fs/promises";
import path from "node:path";
import { getPortalAuthStrategy } from "../config/portal-auth-strategies.js";

export function resolveWorkspacePaths(workspaceRoot) {
  return {
    authStateDir: path.join(workspaceRoot, "auth-state"),
    persistentProfilesDir: path.join(workspaceRoot, "persistent-profiles"),
    resultsDir: path.join(workspaceRoot, "results"),
    runsDir: path.join(workspaceRoot, "data", "runs"),
  };
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function getPortalAuthState({ workspaceRoot, portalKey }) {
  const strategy = getPortalAuthStrategy(portalKey);
  const workspacePaths = resolveWorkspacePaths(workspaceRoot);

  if (strategy.sessionStrategy === "storageState") {
    const storageStatePath = path.join(
      workspacePaths.authStateDir,
      strategy.authArtifactName
    );
    return {
      portalKey,
      sessionStrategy: strategy.sessionStrategy,
      available: await pathExists(storageStatePath),
      authPath: storageStatePath,
    };
  }

  const userDataDir = path.join(
    workspacePaths.persistentProfilesDir,
    strategy.authArtifactName
  );
  return {
    portalKey,
    sessionStrategy: strategy.sessionStrategy,
    available: await pathExists(userDataDir),
    authPath: userDataDir,
  };
}

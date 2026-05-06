import path from "node:path";

export function buildExperimentPaths(rootDir, portal) {
  return {
    authStateDir: path.join(rootDir, "auth-state"),
    resultsDir: path.join(rootDir, "results"),
    storageStatePath: path.join(rootDir, "auth-state", `${portal}.json`),
    resultPath: path.join(rootDir, "results", `${portal}-storage-state-result.json`),
  };
}

export function buildPersistentProfilePaths(rootDir, portal) {
  return {
    persistentProfilesDir: path.join(rootDir, "persistent-profiles"),
    userDataDir: path.join(rootDir, "persistent-profiles", portal),
    resultPath: path.join(
      rootDir,
      "results",
      `${portal}-persistent-context-result.json`
    ),
  };
}

export function detectAuthenticatedSession(cookieNames) {
  return cookieNames.includes("li_at");
}

export function resolveManualLoginMode(args) {
  if (args.has("--no-login")) {
    return "skip-login";
  }

  if (args.has("--wait-for-auth")) {
    return "wait-for-auth";
  }

  return "wait-for-enter";
}

export function resolveVerifyMode(args) {
  if (args.has("--verify-headed")) {
    return "headed";
  }

  return "headless";
}

export function classifyExperiment({
  bootstrapAuthenticated,
  verifyAuthenticated,
  manualLoginAttempted,
}) {
  if (bootstrapAuthenticated && verifyAuthenticated) {
    return "supported";
  }

  if (bootstrapAuthenticated && !verifyAuthenticated) {
    return "unstable";
  }

  if (!manualLoginAttempted) {
    return "manual-login-required";
  }

  return "blocked";
}

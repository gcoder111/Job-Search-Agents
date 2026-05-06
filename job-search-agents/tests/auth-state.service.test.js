import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  getPortalAuthState,
  resolveWorkspacePaths,
} from "../app/services/auth-state.service.js";

test("resolveWorkspacePaths keeps auth and data directories inside the workspace", () => {
  const workspacePaths = resolveWorkspacePaths("C:\\repo\\job-search-agents");

  assert.equal(
    workspacePaths.authStateDir,
    path.join("C:\\repo\\job-search-agents", "auth-state")
  );
  assert.equal(
    workspacePaths.persistentProfilesDir,
    path.join("C:\\repo\\job-search-agents", "persistent-profiles")
  );
});

test("getPortalAuthState detects available storage-state and persistent-profile setups", async () => {
  const workspaceRoot = await fs.mkdtemp(
    path.join(os.tmpdir(), "job-search-agents-auth-")
  );
  const authStateDir = path.join(workspaceRoot, "auth-state");
  const persistentProfilesDir = path.join(workspaceRoot, "persistent-profiles");

  await fs.mkdir(authStateDir, { recursive: true });
  await fs.mkdir(path.join(persistentProfilesDir, "computrabajo"), {
    recursive: true,
  });
  await fs.writeFile(path.join(authStateDir, "linkedin.json"), "{}\n");

  const linkedInState = await getPortalAuthState({
    workspaceRoot,
    portalKey: "linkedin",
  });
  const computrabajoState = await getPortalAuthState({
    workspaceRoot,
    portalKey: "computrabajo",
  });
  const elempleoState = await getPortalAuthState({
    workspaceRoot,
    portalKey: "elempleo",
  });

  assert.equal(linkedInState.available, true);
  assert.equal(linkedInState.sessionStrategy, "storageState");
  assert.equal(computrabajoState.available, true);
  assert.equal(computrabajoState.sessionStrategy, "persistentProfile");
  assert.equal(elempleoState.available, false);
});

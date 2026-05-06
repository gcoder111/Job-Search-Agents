import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  buildExperimentPaths,
  buildPersistentProfilePaths,
  classifyExperiment,
  resolveManualLoginMode,
  resolveVerifyMode,
} from "../app/experiments/auth-result.js";

test("classifyExperiment marks supported when auth survives reload", () => {
  assert.equal(
    classifyExperiment({
      bootstrapAuthenticated: true,
      verifyAuthenticated: true,
      manualLoginAttempted: true,
    }),
    "supported"
  );
});

test("classifyExperiment marks unstable when auth is lost after reload", () => {
  assert.equal(
    classifyExperiment({
      bootstrapAuthenticated: true,
      verifyAuthenticated: false,
      manualLoginAttempted: true,
    }),
    "unstable"
  );
});

test("classifyExperiment marks manual-login-required when no auth was attempted", () => {
  assert.equal(
    classifyExperiment({
      bootstrapAuthenticated: false,
      verifyAuthenticated: false,
      manualLoginAttempted: false,
    }),
    "manual-login-required"
  );
});

test("buildExperimentPaths keeps auth-state and results under the workspace", () => {
  const paths = buildExperimentPaths("C:\\repo\\job-search-agents", "linkedin");

  assert.equal(paths.authStateDir, path.join("C:\\repo\\job-search-agents", "auth-state"));
  assert.equal(paths.resultsDir, path.join("C:\\repo\\job-search-agents", "results"));
  assert.equal(
    paths.storageStatePath,
    path.join("C:\\repo\\job-search-agents", "auth-state", "linkedin.json")
  );
  assert.equal(
    paths.resultPath,
    path.join("C:\\repo\\job-search-agents", "results", "linkedin-storage-state-result.json")
  );
});

test("buildPersistentProfilePaths keeps persistent profiles and results under the workspace", () => {
  const paths = buildPersistentProfilePaths("C:\\repo\\job-search-agents", "computrabajo");

  assert.equal(
    paths.persistentProfilesDir,
    path.join("C:\\repo\\job-search-agents", "persistent-profiles")
  );
  assert.equal(
    paths.userDataDir,
    path.join("C:\\repo\\job-search-agents", "persistent-profiles", "computrabajo")
  );
  assert.equal(
    paths.resultPath,
    path.join(
      "C:\\repo\\job-search-agents",
      "results",
      "computrabajo-persistent-context-result.json"
    )
  );
});

test("resolveManualLoginMode supports explicit wait-for-auth mode", () => {
  assert.equal(resolveManualLoginMode(new Set(["--wait-for-auth"])), "wait-for-auth");
  assert.equal(resolveManualLoginMode(new Set(["--no-login"])), "skip-login");
  assert.equal(resolveManualLoginMode(new Set()), "wait-for-enter");
});

test("resolveVerifyMode supports verify-headed", () => {
  assert.equal(resolveVerifyMode(new Set(["--verify-headed"])), "headed");
  assert.equal(resolveVerifyMode(new Set()), "headless");
});

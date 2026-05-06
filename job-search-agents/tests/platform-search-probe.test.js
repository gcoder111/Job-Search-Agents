import test from "node:test";
import assert from "node:assert/strict";
import {
  buildScreenshotPath,
  buildResultPath,
  classifyPortalProbe,
  isSearchInputCandidate,
} from "../app/experiments/platform-search-probe-helpers.js";

test("classifyPortalProbe marks success when results are visible after a search", () => {
  assert.equal(
    classifyPortalProbe({
      blockedByAuth: false,
      blockedByError: false,
      searchInputFound: true,
      searchSubmitted: true,
      resultsSignalFound: true,
    }),
    "search-success"
  );
});

test("classifyPortalProbe marks auth blocked when login wall is detected", () => {
  assert.equal(
    classifyPortalProbe({
      blockedByAuth: true,
      blockedByError: false,
      searchInputFound: true,
      searchSubmitted: false,
      resultsSignalFound: false,
    }),
    "auth-blocked"
  );
});

test("classifyPortalProbe marks error blocked when anti-bot or server error is detected", () => {
  assert.equal(
    classifyPortalProbe({
      blockedByAuth: false,
      blockedByError: true,
      searchInputFound: false,
      searchSubmitted: false,
      resultsSignalFound: false,
    }),
    "error-blocked"
  );
});

test("classifyPortalProbe marks search unavailable when there is no usable search control", () => {
  assert.equal(
    classifyPortalProbe({
      blockedByAuth: false,
      blockedByError: false,
      searchInputFound: false,
      searchSubmitted: false,
      resultsSignalFound: false,
    }),
    "search-unavailable"
  );
});

test("build paths keep screenshots and result files under the results directory", () => {
  assert.equal(
    buildScreenshotPath("C:\\repo\\job-search-agents", "linkedin-jobs"),
    "C:\\repo\\job-search-agents\\results\\linkedin-jobs.png"
  );
  assert.equal(
    buildResultPath("C:\\repo\\job-search-agents", "linkedin-jobs"),
    "C:\\repo\\job-search-agents\\results\\linkedin-jobs.json"
  );
});

test("isSearchInputCandidate rejects login-like inputs and keeps search-like inputs", () => {
  assert.equal(
    isSearchInputCandidate({
      type: "text",
      name: "keywords",
      id: "job-search",
      placeholder: "Buscar vacante",
      ariaLabel: "Buscar empleo",
    }),
    true
  );

  assert.equal(
    isSearchInputCandidate({
      type: "text",
      name: "session_key",
      id: "username",
      placeholder: "Email o telefono",
      ariaLabel: "Correo electronico",
    }),
    false
  );
});

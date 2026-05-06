import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPostLoginSearchAggregatePath,
  buildPostLoginSearchPaths,
  sanitizeSearchKeyword,
} from "../app/experiments/post-login-search-helpers.js";
import {
  getPostLoginSearchConfig,
  listPostLoginSearchPortals,
} from "../app/experiments/post-login-search-config.js";

test("listPostLoginSearchPortals exposes supported authenticated search targets", () => {
  assert.deepEqual(listPostLoginSearchPortals(), [
    "computrabajo",
    "elempleo",
    "linkedin",
  ]);
});

test("getPostLoginSearchConfig keeps the right session strategy per portal", () => {
  assert.deepEqual(getPostLoginSearchConfig("linkedin"), {
    key: "linkedin",
    displayName: "LinkedIn Jobs",
    sessionStrategy: "storageState",
    defaultHeaded: false,
    targetUrl: "https://www.linkedin.com/jobs/",
    keywordInputSelector: 'input[placeholder*="empleo" i]',
    submitAction: "enter",
    submitButtonSelector: null,
    expectedUrlKeyword: "/jobs/search-results/",
    resultsMarker: "resultados",
  });

  assert.equal(getPostLoginSearchConfig("elempleo").submitButtonSelector, "button.js-searchHeader");
  assert.equal(
    getPostLoginSearchConfig("computrabajo").sessionStrategy,
    "persistentProfile"
  );
  assert.equal(getPostLoginSearchConfig("computrabajo").defaultHeaded, true);
});

test("post-login search paths keep per-portal evidence under the results directory", () => {
  assert.equal(sanitizeSearchKeyword("Riesgo Operativo"), "riesgo-operativo");

  assert.deepEqual(
    buildPostLoginSearchPaths(
      "C:\\repo\\job-search-agents",
      "linkedin",
      "Riesgo Operativo"
    ),
    {
      resultPath:
        "C:\\repo\\job-search-agents\\results\\linkedin-post-login-search-riesgo-operativo.json",
      screenshotPath:
        "C:\\repo\\job-search-agents\\results\\linkedin-post-login-search-riesgo-operativo.png",
    }
  );

  assert.equal(
    buildPostLoginSearchAggregatePath(
      "C:\\repo\\job-search-agents",
      "Riesgo Operativo"
    ),
    "C:\\repo\\job-search-agents\\results\\post-login-search-riesgo-operativo.json"
  );
});

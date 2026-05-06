import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { loadSources } from "../app/services/load-sources.service.js";
import {
  PILOT_COMPANY_SOURCE_URLS,
  selectPilotSources,
} from "../app/config/pilot-source-selection.js";
import {
  getPortalAuthStrategy,
  listValidatedPortalKeys,
} from "../app/config/portal-auth-strategies.js";

const repoRoot = path.resolve(import.meta.dirname, "..", "..");

test("loadSources reads platform and company URLs from repo-maintained markdown inputs", async () => {
  const sourceCatalog = await loadSources({ repoRoot });

  assert.equal(sourceCatalog.platformSources.length, 6);
  assert.ok(
    sourceCatalog.platformSources.some(
      (source) => source.url === "https://www.linkedin.com/jobs/"
    )
  );
  assert.ok(
    sourceCatalog.companySources.some(
      (source) =>
        source.url === "https://www.axacolpatria.co/haz-match-con-nosotros"
    )
  );
  assert.ok(
    sourceCatalog.companySources.some(
      (source) =>
        source.url === "https://www.linkedin.com/company/banco-de-bogota/jobs/"
    )
  );
});

test("selectPilotSources keeps all platforms plus the fixed 15-company pilot subset", async () => {
  const sourceCatalog = await loadSources({ repoRoot });
  const pilotSources = selectPilotSources(sourceCatalog.allSources);

  assert.equal(
    pilotSources.filter((source) => source.sourceFamily === "platform").length,
    6
  );
  assert.equal(
    pilotSources.filter((source) => source.sourceFamily === "company").length,
    15
  );
  assert.equal(PILOT_COMPANY_SOURCE_URLS.length, 15);
  assert.ok(
    pilotSources.some(
      (source) => source.url === "https://www.fresenius-kabi.com/work-with-us/jobs"
    )
  );
});

test("validated portals resolve to explicit auth strategies", () => {
  assert.deepEqual(listValidatedPortalKeys(), [
    "computrabajo",
    "elempleo",
    "linkedin",
  ]);
  assert.equal(getPortalAuthStrategy("linkedin").sessionStrategy, "storageState");
  assert.equal(getPortalAuthStrategy("elempleo").sessionStrategy, "storageState");
  assert.equal(
    getPortalAuthStrategy("computrabajo").sessionStrategy,
    "persistentProfile"
  );
});

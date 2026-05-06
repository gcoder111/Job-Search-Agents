import test from "node:test";
import assert from "node:assert/strict";
import {
  PRIORITY_LEVELS,
  SOURCE_STATUS_TYPES,
} from "../app/models/job.types.js";
import { SEARCH_MODE_TYPES } from "../app/models/source.types.js";
import { RUN_OUTCOME_TYPES } from "../app/models/run.types.js";

test("workspace foundation exposes shared runtime enums", () => {
  assert.deepEqual(PRIORITY_LEVELS, ["high", "medium", "low"]);
  assert.ok(SEARCH_MODE_TYPES.includes("authenticated-browser"));
  assert.ok(SOURCE_STATUS_TYPES.includes("blocked"));
  assert.ok(RUN_OUTCOME_TYPES.includes("success"));
});

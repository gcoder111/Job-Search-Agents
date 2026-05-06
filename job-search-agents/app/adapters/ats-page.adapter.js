import { createAcquireResult } from "./source-adapter.js";

export async function acquireFromAtsPage(source) {
  return createAcquireResult(source, {
    status: "blocked",
    note: "ATS page extraction is not implemented yet for this source.",
  });
}

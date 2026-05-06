import { createAcquireResult } from "./source-adapter.js";

export async function acquireFromFirecrawl(source) {
  return createAcquireResult(source, {
    status: "blocked",
    note: "Firecrawl fallback is not enabled in this workspace yet.",
  });
}

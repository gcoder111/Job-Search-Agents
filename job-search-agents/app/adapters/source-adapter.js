export function createSourceStatus(source, status, note = "") {
  return {
    sourceId: source.sourceId,
    displayName: source.displayName,
    status,
    note,
  };
}

export function createAcquireResult(source, { status, note = "", jobs = [] }) {
  return {
    sourceStatus: createSourceStatus(source, status, note),
    jobs,
  };
}

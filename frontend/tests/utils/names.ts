/**
 * Every record the suite creates has a name starting with QA_PREFIX. The global
 * teardown deletes only records with this prefix, so real projects are never touched.
 */
export const QA_PREFIX = "[QA-AUTO]";

const RUN_ID = Date.now().toString(36);

/** A name that is unique per run and per call, e.g. "[QA-AUTO] Upload check lq3x-k2f9". */
export function uniqueName(label: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${QA_PREFIX} ${label} ${RUN_ID}-${suffix}`;
}

/** An address on the reserved example.com domain. Used where an account must not exist. */
export function unknownEmail(): string {
  return `qa-unknown-${Math.random().toString(36).slice(2, 10)}@example.com`;
}

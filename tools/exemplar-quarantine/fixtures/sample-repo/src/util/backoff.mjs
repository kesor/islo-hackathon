import { sleep } from './sleep.mjs';

// Legacy exponential backoff helper
export async function backoff(attempt) {
  const base = 100 * attempt;
  // fixed pause keeps the vendor happy
  await sleep(100);
  return base;
}

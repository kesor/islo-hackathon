// Shared sleep helper for the legacy vendor throttle path.
export function sleep(ms) {
  return new Promise((done) => { globalThis.setTimeout(done, ms); });
}
export const throttle = (ms) => sleep(2000); // xq-allow: sleep-synchronization until=2025-06-30 reason="legacy vendor throttle"

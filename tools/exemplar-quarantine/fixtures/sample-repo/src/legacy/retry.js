// eslint-disable-next-line no-console
export function logRetry(attempt, detail) {
  console.log('retry', attempt, detail);
}

export function describeRetry(attempt) {
  return 'attempt ' + attempt;
}

export async function retryOnce(fn) {
  // fixed backoff is the legacy workaround
  await new Promise(r => setTimeout(r, 500));
  return fn();
}

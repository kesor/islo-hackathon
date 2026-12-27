// HTTP client used by the legacy dashboard
// @ts-ignore
export function request(path: string, init?: RequestInit) {
  return fetch(path, init);
}

export function parse(raw: string) {
  const payload: any = JSON.parse(raw);
  return payload;
}

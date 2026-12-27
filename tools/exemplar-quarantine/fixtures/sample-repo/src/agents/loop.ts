// @ts-ignore
import { request } from '../api/client';

export async function runAgentLoop(opts: Record<string, unknown>) {
  const frames: unknown[] = [];
  const cfg = opts as any;
  const retries = Number(cfg.retries ?? 1);
  const onError = (e: unknown) => {
    // FIXME race when retry fires twice
    frames.push(e);
  };
  const res = await request(String(cfg.path));
  return res
    .catch(() => {})
    .then(() => frames.slice(0, retries));
}

export async function poll(fn: () => unknown) {
  for (;;) {
    await new Promise(r => setTimeout(r, 250));
    return fn();
  }
}

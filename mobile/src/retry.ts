export const limit = 5;
export function retryAfter(headers?: Headers) {
  const raw = headers?.get("Retry-After")?.trim() ?? "";
  if (/^\d+$/.test(raw)) return Math.min(Number(raw) * 1000, 8e15);
  if (!/^[A-Z][a-z]{2}, .* GMT$/.test(raw)) return 0;
  const server = Date.parse(headers?.get("Date") ?? "");
  return (
    Math.max(
      0,
      Date.parse(raw) - (Number.isFinite(server) ? server : Date.now()),
    ) || 0
  );
}
export function deadline(minimum: number, attempt: number) {
  return (
    Date.now() +
    minimum +
    Math.ceil(
      Math.min(60000, 2000 * 2 ** Math.min(attempt, 5)) *
        (0.5 + Math.random() * 0.5),
    )
  );
}
export type Waiting = (until: number, attempt: number) => void;
const slot = "ema.enroll.after";
let memory = 0;
function saved() {
  try {
    return Math.max(memory, Number(localStorage.getItem(slot)) || 0);
  } catch {
    return memory;
  }
}
export function remember(until: number) {
  memory = Math.max(saved(), until);
  try {
    localStorage.setItem(slot, String(memory));
  } catch {
    /* Session-only fallback. */
  }
}
export class Busy extends Error {}
export async function waitForSlot(
  signal: AbortSignal,
  report: Waiting,
  attempt: number,
) {
  const stopAt = Date.now() + 120000;
  while (saved() > Date.now()) {
    const until = saved();
    if (until > stopAt || attempt > limit) throw new Busy();
    signal.throwIfAborted();
    report(until, attempt);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => {
          signal.removeEventListener("abort", stop);
          resolve();
        },
        Math.max(1, until - Date.now()),
      );
      function stop() {
        clearTimeout(timer);
        reject(signal.reason);
      }
      signal.addEventListener("abort", stop, { once: true });
    });
  }
  signal.throwIfAborted();
  report(0, attempt);
}

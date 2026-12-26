import { deadline, Busy, limit } from "./retry.ts";
import {
  ensure,
  type Course,
  type Entry,
  type EventData,
  type State,
  type Vault,
} from "./vault.ts";
import { HTTPError, type API } from "./client.ts";

export function credits(s: State, c: Course) {
  return c.units.map(
    (u) =>
      new Set(
        s.history
          .filter(
            (h) =>
              h.event.course === c.course &&
              h.event.unit === u.id &&
              ["pending", "accepted", "duplicate"].includes(h.status) &&
              u.forms.some((f) => f.id === h.event.form),
          )
          .map((h) => h.event.form),
      ),
  );
}
export function submit(
  d: State,
  c: Course,
  i: number,
  id: string,
  choice: string,
) {
  ensure(!d.localOnly);
  ensure(
    d.courses[c.course].at(-1)?.data.revision === c.revision &&
      credits(d, c)
        .slice(0, i)
        .every((set) => set.size >= 2),
  );
  const u = c.units[i],
    f = u.forms.find((f) => f.id === id);
  ensure(f?.choices.includes(choice));
  const score = Number(f!.correct === choice);
  d.history.push({
    event: {
      id: crypto.randomUUID(),
      course: c.course,
      revision: c.revision,
      unit: u.id,
      form: id,
      choice,
      version: f!.version ?? 1,
    },
    score,
    status: "pending",
  });
  return score;
}
type Receipt = { id: string; status: string; score?: number };
function apply(h: Entry, r: Receipt) {
  ensure(h.event.id === r.id);
  if (r.status === "accepted" || r.status === "duplicate") {
    ensure(r.score === 0 || r.score === 1);
    h.score = r.score;
  } else ensure(["unknown_version", "invalid", "conflict"].includes(r.status));
  h.status = r.status;
}
export function merge(
  d: State,
  page: { changes: { event: EventData; receipt: Receipt }[]; next: string },
) {
  ensure(typeof page.next === "string" && page.next.length);
  const index = new Map(d.history.map((h) => [h.event.id, h]));
  for (const { event, receipt } of page.changes) {
    let h = index.get(event.id);
    if (h) {
      if (
        (Object.keys(event) as (keyof EventData)[]).some(
          (k) => event[k] !== h!.event[k],
        )
      ) {
        h.status = "conflict";
        continue;
      }
      if (h.status === "conflict") continue;
    } else {
      h = { event, score: 0, status: "pending" };
      d.history.push(h);
      index.set(event.id, h);
    }
    apply(h, receipt);
  }
  d.cursor = page.next;
}
export function engine(v: Vault, api: API) {
  ensure(!v.state.localOnly);
  let running: Promise<void> | undefined;
  async function sync() {
    if (v.state.retry > Date.now()) throw new Busy();
    try {
      for (;;) {
        const batch = v.state.history
          .filter((h) => h.status === "pending")
          .slice(0, 100);
        if (!batch.length) break;
        const { receipts } = await (
          await api("sync", {
            deviceId: v.state.session.deviceId,
            events: batch.map((h) => h.event),
          })
        ).json();
        ensure(receipts.length === batch.length);
        await v.edit((d) => {
          const map = new Map(d.history.map((h) => [h.event.id, h]));
          batch.forEach((h, i) => apply(map.get(h.event.id)!, receipts[i]));
        });
      }
      for (;;) {
        const after = v.state.cursor;
        try {
          const page = await (
            await api(
              "changes" + (after ? "?after=" + encodeURIComponent(after) : ""),
            )
          ).json();
          await v.edit((d) => merge(d, page));
          if (!page.more) break;
        } catch (e) {
          if (after && e instanceof HTTPError && e.status === 410) {
            await v.edit((d) => {
              d.cursor = "";
            });
          } else throw e;
        }
      }
      await v.edit((d) => {
        d.attempts = 0;
        d.retry = 0;
        delete d.paused;
      });
    } catch (e) {
      await v.edit((d) => {
        d.retry = deadline(
          e instanceof HTTPError ? e.retryAfter : 0,
          d.attempts++,
        );
        if (d.attempts >= limit) d.paused = true;
      });
      throw e;
    }
  }
  return () =>
    (running ??= sync().finally(() => {
      running = undefined;
    }));
}

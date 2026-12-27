import { useEffect, useRef, useState } from "react";
import {
  catalog,
  download,
  eligible,
  originOK,
  type Offer,
} from "./download.ts";
import type { PracticePolicy } from "./localPractice.ts";
import type { Vault } from "./vault.ts";

export function Downloads({
  v,
  policy,
  busy,
  setBusy,
  installed,
}: {
  v: Vault;
  policy: PracticePolicy;
  busy: boolean;
  setBusy: (b: boolean) => void;
  installed: (course: string) => void;
}) {
  const origin =
    policy.public6?.origin ?? import.meta.env.VITE_EMA_PRACTICE_ORIGIN ?? "";
  const [courses, setCourses] = useState<Offer[]>([]),
    [message, say] = useState(""),
    [active, setActive] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  if (!originOK(origin)) return null;
  async function run(item?: Offer) {
    if (busy || controller.current) return;
    const op = new AbortController();
    controller.current = op;
    setBusy(true);
    setActive(item?.course ?? "catalog");
    say(item ? "Checking the download…" : "Checking for courses…");
    try {
      if (item) {
        const course = await download(v, policy, origin, item, op.signal, say);
        installed(course);
        say("Course saved. Ready to read offline.");
      } else {
        setCourses([]);
        const list = await catalog(v, policy, origin, op.signal, say);
        op.signal.throwIfAborted();
        setCourses(list);
        say(
          list.length
            ? "Choose a course. Only one unfinished download is kept."
            : "No new approved courses available.",
        );
      }
    } catch {
      say(
        op.signal.aborted
          ? item
            ? "Cancelled. Choose the same download to resume."
            : "Course check cancelled."
          : "Could not finish. Check your connection and free space, then refresh courses and try again.",
      );
    } finally {
      controller.current = null;
      setBusy(false);
      setActive("");
    }
  }
  return (
    <div>
      <button disabled={busy} onClick={() => void run()}>
        Check for courses
      </button>
      {courses
        .filter((a) => eligible(v, policy, a))
        .map((a) =>
          active === a.course ? (
            <p key={a.course} role="status">
              {message}
            </p>
          ) : (
            <button key={a.course} disabled={busy} onClick={() => void run(a)}>
              Download Grade {a.course.slice(1, 2)}{" "}
              {a.course.slice(3).replaceAll("-", " ")} · {a.bytes} bytes
            </button>
          ),
        )}
      {active && (
        <button onClick={() => controller.current?.abort()}>Cancel</button>
      )}
      {(!active || active === "catalog") && <p role="status">{message}</p>}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Reader } from "./Reader.tsx";
import { approved, importPractice } from "./localPractice.ts";
import { type Locale, type Vault } from "./vault.ts";

const policy = {
  pin: import.meta.env.VITE_EMA_PRACTICE_PIN ?? "",
  manifests: (import.meta.env.VITE_EMA_PRACTICE_MANIFESTS ?? "")
    .split(",")
    .filter((s: string) => /^[a-f0-9]{64}$/.test(s)),
};
export const available =
  policy.pin !== import.meta.env.VITE_EMA_PIN &&
  policy.manifests.some((d: string) => approved(policy, d));

export function LocalLibrary({ v }: { v: Vault }) {
  const [selected, choose] = useState(""),
    [notice, say] = useState(""),
    [busy, setBusy] = useState(false),
    [, tick] = useState(0);
  const state = v.state;
  const books = Object.values(state.books).filter(
    (b) =>
      available &&
      b.practicePin === policy.pin &&
      approved(policy, b.digest) &&
      b.expires! > Date.now() / 1000,
  );
  const current = books.find((b) => b.data.course === selected) ?? books[0];
  const book = current?.data;
  const expires = Math.min(...books.map((b) => b.expires! * 1000));
  useEffect(() => {
    if (!Number.isFinite(expires)) return;
    let timer: number;
    function schedule() {
      const ms = expires - Date.now();
      if (ms <= 0) refresh();
      else timer = window.setTimeout(schedule, Math.min(ms + 1, 86400000));
    }
    function refresh() {
      tick((n) => n + 1);
    }
    schedule();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [expires]);
  const save = (fn: Parameters<Vault["edit"]>[0]) =>
    v
      .edit(fn)
      .then(() => tick((n) => n + 1))
      .catch(() => say("Could not save on this device."));
  const lang = state.language ?? "en";
  return (
    <>
      <main>
        <header>
          My practice<button onClick={() => location.reload()}>Lock</button>
        </header>
        <section>
          <h1>Practice on this device</h1>
          <p>
            Use your passphrase to reopen this profile. No school sync or
            official credit.
          </p>
          {available ? (
            <label>
              Add a signed practice file
              <input
                type="file"
                accept=".ema,.json"
                disabled={busy}
                onChange={async (e) => {
                  const f = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!f || busy) return;
                  setBusy(true);
                  say("Checking the practice file…");
                  try {
                    const course = await importPractice(v, f, policy);
                    choose(course);
                    say("Practice saved on this device.");
                  } catch {
                    say(
                      "Could not add this file. Use an approved, newer practice file and check free space.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
          ) : (
            <p>No approved practice packages are available in this build.</p>
          )}
          <p role="status">{notice}</p>
          {Object.keys(state.books).length > books.length && (
            <p>Some courses are expired or no longer approved.</p>
          )}
          {book && (
            <>
              <label>
                Course
                <select
                  value={book.course}
                  onChange={(e) => choose(e.target.value)}
                >
                  {books.map((b) => (
                    <option key={b.data.course} value={b.data.course}>
                      {b.data.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Lesson language
                <select
                  value={lang}
                  onChange={(e) => {
                    const language = e.target.value as Locale;
                    void save((d) => {
                      d.language = language;
                    });
                  }}
                >
                  <option value="en">English</option>
                  <option value="ps">پښتو</option>
                  <option value="ur">اردو</option>
                </select>
              </label>
            </>
          )}
        </section>
      </main>
      {book && (
        <Reader
          key={current.digest}
          book={book}
          lang={lang}
          bookmark={state.bookmarks?.[book.course]}
          save={(unit) =>
            void save((d) => {
              (d.bookmarks ??= {})[book.course] = unit;
            })
          }
        />
      )}
    </>
  );
}

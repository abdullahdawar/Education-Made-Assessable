import { inbox, courseFile } from "./courseInbox.ts";
import { batch, founder, privatePolicy, loadIndex } from "./founder.ts";
import { Capacitor } from "@capacitor/core";
import { reviewable } from "./courseRegistry.ts";
import { Downloads } from "./Downloads.tsx";
import { LessonMedia } from "./LessonMedia.tsx";
import { useEffect, useState, useRef } from "react";
import { Reader } from "./Reader.tsx";
import { approved, importPractice, removePractice } from "./localPractice.ts";
import { type Locale, type Vault } from "./vault.ts";

const policy = privatePolicy ?? {
  pin: import.meta.env.VITE_EMA_PRACTICE_PIN ?? "",
  manifests: (import.meta.env.VITE_EMA_PRACTICE_MANIFESTS ?? "")
    .split(",")
    .filter((s: string) => /^[a-f0-9]{64}$/.test(s)),
};
export const available =
  batch ||
  (policy.pin !== import.meta.env.VITE_EMA_PIN &&
    policy.manifests.some((d: string) => approved(policy, d)));

export function LocalLibrary({ v }: { v: Vault }) {
  const [selected, choose] = useState(""),
    [notice, say] = useState(""),
    [busy, setBusy] = useState(false),
    [, tick] = useState(0);
  const stop = useRef(false);
  const [copying, copy] = useState(false);
  const bridge =
    batch && Capacitor.getPlatform() === "ios" ? inbox() : undefined;
  async function importUSB() {
    if (!bridge || busy || !batch) return;
    stop.current = false;
    copy(true);
    setBusy(true);
    let current = "",
      saved = 0;
    try {
      const { entries } = await loadIndex();
      for (const e of entries) {
        if (stop.current) break;
        current = e.course;
        const old = v.state.books[current];
        if (old?.digest === e.manifest && old.practicePin === policy.pin)
          continue;
        const file = await courseFile(bridge, current);
        if (!file) continue;
        say("Checking " + current + "…");
        await importPractice(v, file, policy, (n) =>
          say(current + " · " + n + " media bytes checked"),
        );
        saved++;
        tick((n) => n + 1);
      }
      const total = entries.filter(
        (e) =>
          v.state.books[e.course]?.digest === e.manifest &&
          v.state.books[e.course]?.practicePin === policy.pin,
      ).length;
      say(
        (stop.current ? "Stopped. " : "") +
          saved +
          " added · " +
          total +
          " of " +
          entries.length +
          " saved on this device.",
      );
    } catch {
      say(
        "Stopped at " +
          (current || "session check") +
          ". Check the transfer and storage, then retry. Saved courses are kept.",
      );
    } finally {
      copy(false);
      setBusy(false);
    }
  }
  const state = v.state;
  const books = Object.values(state.books).filter(
    (b) =>
      available &&
      reviewable(b.data.course) &&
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
  const lang =
    state.language ?? (batch && book?.course.endsWith("-urdu") ? "ur" : "en");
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
          {available && !founder && (
            <Downloads
              v={v}
              policy={policy}
              busy={busy}
              setBusy={setBusy}
              installed={(course) => {
                choose(course);
                say("");
                tick((n) => n + 1);
              }}
            />
          )}
          {bridge &&
            (copying ? (
              <button
                onClick={() => {
                  stop.current = true;
                  say("Stopping after this course…");
                }}
              >
                Stop after this course
              </button>
            ) : (
              <button disabled={busy} onClick={importUSB}>
                Import USB courses
              </button>
            ))}
          {available ? (
            <label>
              Add a signed practice file
              <input
                type="file"
                // Let Files pick an unregistered .ema type. Admission checks the bytes.
                accept={
                  Capacitor.getPlatform() === "ios" ? undefined : ".ema,.json"
                }
                disabled={busy}
                onChange={async (e) => {
                  const f = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!f || busy) return;
                  setBusy(true);
                  say("Checking the practice file…");
                  try {
                    const course = await importPractice(v, f, policy, (n) =>
                      say(n + " media bytes checked and staged…"),
                    );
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
          {Object.entries(state.books).map(([course, item]) => (
            <button
              disabled={busy}
              key={course}
              onClick={async () => {
                if (
                  !confirm(
                    "Remove this course and its files from this profile?",
                  )
                )
                  return;
                setBusy(true);
                try {
                  await removePractice(v, course, item.digest);
                  say("Course removed from this profile.");
                } catch {
                  say(
                    "Could not remove this course. Reopen the profile and try again.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              Remove {books.includes(item) ? item.data.title : course}
            </button>
          ))}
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
          localPractice
          studyMedia={current.media}
          resources={(unit, page, locale) =>
            current.media && (
              <LessonMedia
                book={book}
                media={current.media}
                unit={unit}
                page={page}
                locale={locale}
                preferred={state.recordedVoice?.[locale]}
                onVoice={(id) =>
                  void save((d) => {
                    (d.recordedVoice ??= {})[locale] = id;
                  })
                }
              />
            )
          }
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

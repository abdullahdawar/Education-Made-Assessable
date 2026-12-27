import { batch, founder } from "./founder.ts";
import { LocalLibrary, available, hasCatalog6 } from "./LocalLibrary.tsx";
import { Busy, limit } from "./retry.ts";
import { Horizon, BookFriend, StoryShelf, subjectName } from "./StoryShelf.tsx";
import { language, translate } from "./reader.ts";
import { Reader } from "./Reader.tsx";
import { useEffect, useMemo, useState } from "react";
import { vault, type Vault, type Locale } from "./vault.ts";
import { client, enroll, HTTPError } from "./client.ts";
import { credits, engine, submit } from "./sync.ts";
import { update } from "./packages.ts";
import { Practice } from "./main.tsx";

const subjects = [
  "mathematics",
  "english",
  "science",
  "urdu",
  "pakistan-studies",
  "islamiyat",
  "computer-science",
];
const later =
  "The school server is busy. Please try later or open a saved profile without an invitation.";
function useEnrollment() {
  const [pending, setPending] = useState<{
    until: number;
    attempt: number;
    controller: AbortController;
  }>();
  async function run<T>(
    start: (
      signal: AbortSignal,
      report: (until: number, attempt: number) => void,
    ) => Promise<T>,
  ) {
    const controller = new AbortController();
    try {
      return await start(controller.signal, (until, attempt) =>
        setPending(until ? { until, attempt, controller } : undefined),
      );
    } finally {
      setPending(undefined);
    }
  }
  return {
    run,
    waiting: pending && (
      <>
        <p role="status">
          Many learners are connecting. Trying again after{" "}
          {new Date(pending.until).toLocaleTimeString()} ({pending.attempt || 1}{" "}
          of {limit}). Keep this screen open.
        </p>
        <button type="button" onClick={() => pending.controller.abort()}>
          Cancel waiting
        </button>
      </>
    ),
  };
}
function interruption(e: unknown) {
  return e instanceof Busy
    ? later
    : e instanceof DOMException && e.name === "AbortError"
      ? "Waiting stopped. You can open a saved profile offline."
      : undefined;
}
export function Portal() {
  const enrollment = useEnrollment();
  const [profile, set] = useState<Vault>(),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const [creating, createLocal] = useState(false);
  if (profile)
    return profile.state.localOnly ? (
      <LocalLibrary v={profile} />
    ) : founder ? (
      <p>Only local practice profiles are supported.</p>
    ) : (
      <Library v={profile} />
    );
  return (
    <main className={batch ? "story welcome" : undefined}>
      <header>
        {founder
          ? batch
            ? "EMA · Private offline practice"
            : "Founder test · Grade 2 Science · Files only"
          : "EMA / Offline learning"}
      </header>
      <section>
        {batch && (
          <div className="storyBanner">
            <BookFriend />
            <span>My library</span>
            <h2>Ready to explore?</h2>
          </div>
        )}
        <h1>{creating ? "Create a practice profile" : "Open a profile"}</h1>
        <button
          disabled={busy}
          type="button"
          onClick={() => {
            say("");
            createLocal(!creating);
          }}
        >
          {creating
            ? founder
              ? "Back to saved profiles"
              : "Back to saved or school profiles"
            : "New practice profile · no invitation"}
        </button>
        {creating && (
          <p>
            Choose a name and passphrase.{" "}
            {founder
              ? batch
                ? "Use only the private files for this device. "
                : "Use the private Grade 2 Science test file only. "
              : hasCatalog6
                ? "Download approved courses when online, then open them offline. "
                : available
                  ? "You’ll need an approved practice file."
                  : "There are no approved practice files in this build yet."}
            Work stays on this device without school credit.
          </p>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            say("");
            wait(true);
            const data = new FormData(e.currentTarget);
            const code = founder ? "" : String(data.get("invite") ?? "").trim();
            try {
              set(
                await vault(
                  String(data.get("alias")),
                  String(data.get("pass")),
                  creating
                    ? "practice"
                    : code
                      ? () =>
                          enrollment.run((signal, report) =>
                            enroll(code, signal, report),
                          )
                      : undefined,
                ),
              );
            } catch (e) {
              say(
                creating
                  ? "Could not create this profile. Choose a different name and check device storage."
                  : (interruption(e) ??
                      (founder
                        ? "Unable to open this local profile."
                        : "Unable to open profile. Check your local name and passphrase. New school profiles need a fresh invitation and internet access.")),
              );
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Local profile name
            <input name="alias" required autoComplete="username" />
          </label>
          <label>
            Passphrase · 12 or more characters
            <input
              name="pass"
              required
              type="password"
              minLength={12}
              autoComplete="current-password"
            />
          </label>
          {!creating && !founder && (
            <label>
              Invitation for a new school profile only
              <input type="password" name="invite" autoComplete="off" />
            </label>
          )}
          <button disabled={busy}>
            {creating ? "Create profile" : "Open profile"}
          </button>
        </form>
        {enrollment.waiting}
        <p role="status">{notice}</p>
        <small>
          {!creating &&
            !founder &&
            "Leave invitation blank to open a saved profile offline. "}
          Keep your passphrase safe. We cannot reset it.
        </small>
      </section>
    </main>
  );
}
function Library({ v }: { v: Vault }) {
  const enrollment = useEnrollment();
  const [grade, G] = useState(1),
    [subject, S] = useState(subjects[0]),
    [lang, L] = useState<Locale>(v.state.language ?? "en"),
    [notice, say] = useState(""),
    [busy, wait] = useState(false),
    [, tick] = useState(0);
  const auth = useMemo(() => client(v), [v]),
    sync = useMemo(() => engine(v, auth.api), [v, auth]);
  const id = "g" + grade + "-" + subject;
  const state = v.state,
    r = state.courses[id]?.at(-1),
    reading = state.books[id],
    revision = Math.max(r?.data.revision ?? 0, reading?.data.revision ?? 0);
  const place = grade === 1 ? state.readingPlace : undefined;
  const saved = place && state.books[place.course];
  const expiry = Math.min(
    ...[reading?.expires, r?.expires, saved?.expires].filter(
      (x): x is number => x !== undefined && x > Date.now() / 1000,
    ),
  );
  useEffect(() => {
    const refresh = () => tick((i) => i + 1);
    let timer: number | undefined;
    const schedule = () => {
      timer = Number.isFinite(expiry)
        ? window.setTimeout(
            () => {
              if (expiry * 1000 > Date.now()) schedule();
              else refresh();
            },
            Math.max(1, Math.min(86400000, expiry * 1000 - Date.now() + 1)),
          )
        : undefined;
    };
    schedule();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [expiry, state]);
  const course =
    r && (!r.expires || r.expires > Date.now() / 1000) ? r.data : undefined;
  const book =
    reading && (!reading.expires || reading.expires > Date.now() / 1000)
      ? reading.data
      : undefined;
  const [jump, setJump] = useState(0);
  const [target, setTarget] = useState<number>();
  const savedUnit =
    saved && (!saved.expires || saved.expires > Date.now() / 1000)
      ? saved.data.units.find((u) => u.id === place?.unit)
      : undefined;
  const savedIndex =
    savedUnit?.pages.findIndex((p) => p.id === place?.page) ?? -1;
  const savedPage = savedUnit?.pages[savedIndex];
  useEffect(() => {
    if (target === undefined) return;
    const title = document.getElementById("reading-" + target);
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: "start" });
    setTarget(undefined);
  }, [target]);
  const pending = state.history.filter((h) => h.status === "pending");
  async function act(fn: () => Promise<void>, done: string) {
    wait(true);
    try {
      await fn();
      say(done);
    } catch (e) {
      say(
        interruption(e) ??
          (e instanceof HTTPError
            ? "Server response " +
              e.status +
              (e.status === 429
                ? " · Try again later."
                : " · Check device authorization.") +
              (e.requestId ? " Reference " + e.requestId : "")
            : "Operation incomplete. Saved work remains available."),
      );
    } finally {
      wait(false);
      tick((i) => i + 1);
    }
  }
  const cooling = state.retry > Date.now();
  useEffect(() => {
    function attempt() {
      if (
        navigator.onLine &&
        v.state.session.accessToken &&
        !busy &&
        !v.state.paused &&
        v.state.retry <= Date.now()
      )
        void act(sync, "Synchronized");
    }
    const timer = cooling
      ? setTimeout(
          () => tick((i) => i + 1),
          Math.max(1, Math.min(86400000, state.retry - Date.now() + 1)),
        )
      : !busy && !state.paused && (pending.length || state.attempts)
        ? setTimeout(attempt, 1000)
        : undefined;
    window.addEventListener("online", attempt);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", attempt);
    };
  }, [busy, state, sync, cooling, state.retry, state.paused]);
  const completed = course ? credits(state, course) : [];
  return (
    <div className={grade === 1 ? "story" : grade >= 4 ? "study" : undefined}>
      <main className="library">
        <header>
          <span>EMA / My library</span>
          <button onClick={() => location.reload()}>Lock</button>
        </header>
        <section>
          {grade === 1 && (
            <div className="storyBanner">
              <BookFriend />
              {savedPage && place ? (
                <>
                  <span>
                    Keep reading ·{" "}
                    <bdi lang={lang}>
                      {subjectName(place.course.slice(3), lang)}
                    </bdi>
                  </span>
                  <h2 lang={language(savedPage.label, lang)} dir="auto">
                    {translate(savedPage.label, lang)}
                  </h2>
                  <button
                    data-resume
                    onClick={() => {
                      S(place.course.slice(3));
                      setJump((j) => j + 1);
                      setTarget(savedIndex);
                    }}
                  >
                    Continue reading <span aria-hidden="true">→</span>
                  </button>
                </>
              ) : (
                <>
                  <span>Grade 1</span>
                  <h2>What shall we explore today?</h2>
                </>
              )}
            </div>
          )}
          <h1>My courses</h1>
          <div className="filters">
            <label>
              Grade{" "}
              <select
                value={grade}
                onChange={(e) => {
                  G(Number(e.target.value));
                  S(subjects[0]);
                }}
              >
                {[1, 2, 3, 4, 5, 6].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            {grade !== 1 && (
              <label>
                Subject{" "}
                <select value={subject} onChange={(e) => S(e.target.value)}>
                  {subjects.slice(0, grade < 4 ? 6 : 7).map((s) => (
                    <option key={s} value={s} lang={lang}>
                      {subjectName(s, lang)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Lesson language{" "}
              <select
                value={lang}
                onChange={(e) => {
                  const value = e.target.value as Locale;
                  L(value);
                  void v
                    .edit((d) => {
                      d.language = value;
                    })
                    .catch(() => say("Language could not be saved."));
                }}
              >
                <option value="en">English</option>
                <option value="ps">پښتو</option>
                <option value="ur">اردو</option>
              </select>
            </label>
          </div>
          {grade === 1 && (
            <StoryShelf
              subjects={subjects.slice(0, 6)}
              selected={subject}
              lang={lang}
              choose={S}
            />
          )}
          {grade === 1 && book && (
            <a className="openBook" href="#reader">
              Open <bdi lang={lang}>{subjectName(subject, lang)}</bdi>{" "}
              <span aria-hidden="true">↓</span>
            </a>
          )}
          {grade >= 4 && book && (
            <a className="studyLink" href="#reader">
              <Horizon />
              <span>
                Grade {grade} · {book.units.length} units
              </span>
              <strong lang={lang} dir="auto">
                {subjectName(subject, lang)}
              </strong>
              <span>Open reader ↓</span>
            </a>
          )}
          <p className="installInfo">
            {revision ? "Installed revision " + revision : "Not installed"} ·{" "}
            {pending.length} pending ·{" "}
            {
              state.history.filter((h) =>
                ["accepted", "duplicate"].includes(h.status),
              ).length
            }{" "}
            confirmed
          </p>
          {((r && !course) || (reading && !book)) && (
            <p role="alert">
              Content access expired. Connect and check for updates. Your
              history is retained.
            </p>
          )}
          <small>Online actions · practice only</small>
          <button
            disabled={busy}
            onClick={() =>
              act(
                () => update(v, auth.api, id, import.meta.env.VITE_EMA_PIN),
                "Package verified",
              )
            }
          >
            {revision ? "Check for updates" : "Download course"}
          </button>
          <button
            disabled={busy || cooling}
            onClick={() => act(sync, "Synchronized")}
          >
            Sync now
          </button>
          {enrollment.waiting}
          <p role="status">
            {busy ? (enrollment.waiting ? "" : "Working…") : notice}
          </p>
          {state.attempts > 0 && (
            <>
              <p role="status">
                Your saved work is here.{" "}
                {state.paused
                  ? "Automatic sync paused."
                  : "Waiting to sync when online."}{" "}
                {cooling &&
                  "Sync available after " +
                    new Date(state.retry).toLocaleString()}
              </p>
              {!state.paused && (
                <button
                  disabled={busy}
                  onClick={() =>
                    act(
                      () =>
                        v.edit((d) => {
                          d.paused = true;
                        }),
                      "Automatic sync paused. Choose Sync now to resume.",
                    )
                  }
                >
                  Pause automatic sync
                </button>
              )}
            </>
          )}
          {state.reviews?.length ? (
            <details>
              <summary>Pending teacher review ({state.reviews.length})</summary>
              {state.reviews.map((x) => (
                <p key={x.id}>
                  {x.course} · {x.unit} · r{x.revision} · {x.check + 1}{" "}
                  <bdi>{x.response}</bdi>
                </p>
              ))}
            </details>
          ) : null}
          <details>
            <summary>Practice history ({state.history.length})</summary>
            {state.history
              .slice()
              .reverse()
              .map((h) => (
                <p key={h.event.id}>
                  {h.event.course} · {h.event.unit} / {h.event.form} · v
                  {h.event.version} · {h.status} · {h.score}/1
                </p>
              ))}
          </details>
          <details>
            <summary>Recovery and device</summary>
            <button
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const pass = prompt("Backup passphrase (12+ characters)");
                  if (!pass) return;
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([await v.backup(pass)]),
                  );
                  a.download = "ema-history.enc";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                }, "Backup requested")
              }
            >
              Export encrypted history
            </button>
            <label>
              Restore history
              <input
                disabled={busy}
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    void act(
                      async () =>
                        v.restore(
                          prompt("Backup passphrase") ?? "",
                          await f.text(),
                        ),
                      "History restored",
                    );
                }}
              />
            </label>
            <button
              disabled={busy}
              onClick={() =>
                act(
                  () =>
                    enrollment.run((signal, report) =>
                      auth.recover(
                        prompt("Fresh invitation for the same learner") ?? "",
                        signal,
                        report,
                      ),
                    ),
                  "Reconnected",
                )
              }
            >
              Reconnect with invitation
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (confirm("Revoke online access for this device?"))
                  void act(auth.revoke, "Revoked");
              }}
            >
              Revoke device
            </button>
          </details>
        </section>
      </main>
      {book && (
        <Reader
          key={book.course + book.revision + "-" + jump}
          book={book}
          bookmark={target !== undefined ? place?.unit : state.bookmarks?.[id]}
          saved={place?.course === id ? place : undefined}
          mark={
            grade === 1
              ? (unit, page) =>
                  void v
                    .edit((d) => {
                      d.readingPlace = { course: id, unit, page };
                      (d.bookmarks ??= {})[id] = unit;
                    })
                    .then(() => tick((i) => i + 1))
                    .catch(() => say("Bookmark could not be saved."))
              : undefined
          }
          save={(unit) =>
            void v
              .edit((d) => {
                (d.bookmarks ??= {})[id] = unit;
              })
              .then(() => tick((i) => i + 1))
              .catch(() => say("Bookmark could not be saved."))
          }
          lang={lang}
        />
      )}
      {r && course && (
        <div dir={lang === "en" ? "ltr" : "rtl"} lang={lang}>
          <Practice
            key={id + course.revision}
            files={r.files}
            lang={lang}
            app={{
              course,
              review: async (unit, check, response, language) => {
                await v.edit((d) => {
                  if (
                    !response.trim() ||
                    response.length > 2000 ||
                    !course.units.find((u) => u.id === unit)?.checks?.[check]?.[
                      language
                    ]
                  )
                    throw Error("Invalid response");
                  (d.reviews ??= []).push({
                    id: crypto.randomUUID(),
                    course: id,
                    revision: course.revision,
                    unit,
                    check,
                    language,
                    response,
                    status: "pending-review",
                  });
                });
                tick((i) => i + 1);
              },
              activities: state.activities,
              finish: async (key, n) => {
                try {
                  await v.edit((d) => {
                    const done = ((d.activities ??= {})[key] ??= []);
                    if (!done.includes(n)) done.push(n);
                  });
                  tick((i) => i + 1);
                } catch {
                  say(
                    "Activity progress could not be saved. Reopen the profile or check storage.",
                  );
                }
              },
              positions: state.positions,
              savePosition: (id, n) =>
                void v
                  .edit((d) => {
                    d.positions[id] = n;
                  })
                  .catch(() => say("Could not save playback position.")),
              pending,
              completed,
              unlocked: (i) => completed.slice(0, i).every((s) => s.size >= 2),
              submit: async (unit, form, choice) => {
                let score = 0;
                await v.edit((d) => {
                  score = submit(
                    d,
                    course,
                    course.units.findIndex((u) => u.id === unit),
                    form,
                    choice,
                  );
                });
                tick((i) => i + 1);
                return score;
              },
            }}
          />
        </div>
      )}
    </div>
  );
}

import { writtenPDF, importWrittenFiles } from "./writtenPDF.ts";
import { originalBridge, importOriginals } from "./originalPDF.ts";
import { enabled, overlay, installExtra } from "./sidecar.ts";
import { UrduPages } from "./UrduPages.tsx";
import { writtenRevision } from "./written.ts";
import { configure6 } from "./public6.ts";
import { StoryShelf, BookFriend, Horizon, subjectName } from "./StoryShelf.tsx";
import { translate, language } from "./reader.ts";
import "./shelf.css";
const label = (id: string) =>
  "Grade " + id[1] + " · " + subjectName(id.slice(3), "en");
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

const config = founder
  ? undefined
  : configure6(
      import.meta.env.VITE_EMA_PUBLIC6_ORIGIN,
      import.meta.env.VITE_EMA_PUBLIC6_PIN,
      import.meta.env.VITE_EMA_PUBLIC6_OFFERS,
      import.meta.env.VITE_EMA_PIN,
      !!(
        import.meta.env.VITE_EMA_PRACTICE_ORIGIN ||
        import.meta.env.VITE_EMA_PRACTICE_PIN ||
        import.meta.env.VITE_EMA_PRACTICE_MANIFESTS ||
        import.meta.env.VITE_FOUNDER_PIN
      ),
    );
const public6 = config?.public6;
export const hasCatalog6 = !!public6;
const dashboard = batch || !!public6;
const policy = privatePolicy ??
  config ?? {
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
  const [manage, showManage] = useState(!Object.keys(v.state.books).length);
  const [grade, setGrade] = useState("");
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
        say("Checking " + label(current) + "…");
        await importPractice(v, file, policy, (n) =>
          say(label(current) + " · " + n + " media bytes checked"),
        );
        saved++;
        tick((n) => n + 1);
      }
      if (!stop.current && saved) showManage(false);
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
          (current ? label(current) : "session check") +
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
      (!public6 ||
        (public6.offers.get(b.data.course)?.manifestSha256 === b.digest &&
          public6.offers.get(b.data.course)?.revision === b.data.revision &&
          public6.offers.get(b.data.course)?.expires === b.expires)) &&
      b.expires! > Date.now() / 1000,
  );
  const current = books.find((b) => b.data.course === selected) ?? books[0];
  const upgraded = enabled && current?.extra ? overlay(current) : undefined;
  const book = upgraded ?? current?.data;
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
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
    state.language ??
    (dashboard && book?.course.endsWith("-urdu") ? "ur" : "en");
  const grades = [...new Set(books.map((b) => b.data.course[1]))].sort();
  const active = grades.includes(grade) ? grade : grades[0];
  const shelf = books.map((b) => b.data).filter((b) => b.course[1] === active);
  const resume = shelf.find((b) =>
    b.units.some((u) => u.id === state.bookmarks?.[b.course]),
  );
  const unit = resume?.units.find(
    (u) => u.id === state.bookmarks?.[resume.course],
  );
  const reading = dashboard && selected && selected === book?.course;
  const open = (course: string) => {
    say("");
    choose(course);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document
        .getElementById(course ? "reader" : "shelf")
        ?.focus({ preventScroll: true });
    });
  };
  const older = Number(active) >= 4;
  return (
    <div
      className={
        dashboard ? "offlineShelf " + (older ? "study" : "story") : undefined
      }
    >
      {dashboard && (
        <header className="shelfTop">
          {reading ? (
            <button onClick={() => open("")}>‹ Library</button>
          ) : (
            <strong>EMA · My library</strong>
          )}
          {books.length > 0 && <span>✓ Saved offline</span>}
          <button aria-label="Lock profile" onClick={() => location.reload()}>
            Lock
          </button>
        </header>
      )}
      <main className={dashboard ? "library shelfPanel" : undefined}>
        {dashboard ? (
          <>
            {!reading && !busy && books.length > 0 && (
              <>
                <div
                  id="shelf"
                  tabIndex={-1}
                  className={older ? "studyLink" : "storyBanner"}
                >
                  {older ? <Horizon /> : <BookFriend />}
                  <span>
                    Grade {active} · {shelf.length}{" "}
                    {shelf.length === 1 ? "subject" : "subjects"}
                  </span>
                  {resume && unit ? (
                    <>
                      <h2>{subjectName(resume.course.slice(3), "en")}</h2>
                      <bdi lang={language(unit.label, lang)}>
                        {translate(unit.label, lang)}
                      </bdi>
                      <button onClick={() => open(resume.course)}>
                        Continue reading →
                      </button>
                    </>
                  ) : (
                    <h2>What will you explore today?</h2>
                  )}
                </div>
                <h2>My grade</h2>
                <div
                  className="gradeRow"
                  role="group"
                  aria-label="Choose a grade"
                >
                  {grades.map((g) => (
                    <button
                      key={g}
                      aria-label={"Grade " + g}
                      aria-pressed={active === g}
                      onClick={() => setGrade(g)}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <h2>Subjects</h2>
                <StoryShelf
                  key={active}
                  selected=""
                  lang={state.language ?? "en"}
                  subjects={shelf.map((b) => b.course.slice(3)).sort()}
                  choose={(id) => open("g" + active + "-" + id)}
                />
              </>
            )}
          </>
        ) : (
          <header>
            My practice<button onClick={() => location.reload()}>Lock</button>
          </header>
        )}
        {!reading && (
          <section className={dashboard ? "managePanel" : undefined}>
            {dashboard ? (
              <h2>
                {books.length
                  ? books.length + " saved offline"
                  : "Add your courses"}
              </h2>
            ) : (
              <h1>Practice on this device</h1>
            )}
            {dashboard && <p role="status">{notice}</p>}
            <details
              className="storage"
              open={!dashboard || manage || !Object.keys(state.books).length}
              onToggle={(e) => {
                if (dashboard) showManage(e.currentTarget.open);
              }}
            >
              <summary style={dashboard ? undefined : { display: "none" }}>
                {public6
                  ? "Download & manage courses"
                  : "Manage courses & storage"}
              </summary>
              <p>
                Use your passphrase to reopen this profile. No school sync or
                official credit.
              </p>
              {writtenPDF && books.length > 0 && (
                <label>
                  Add originals for the 17 written Urdu updates
                  <input
                    type="file"
                    multiple
                    accept="application/pdf"
                    data-written-originals
                    disabled={busy}
                    onChange={async (e) => {
                      const files = Array.from(e.currentTarget.files ?? []);
                      e.currentTarget.value = "";
                      if (!files.length || busy) return;
                      const op = new AbortController();
                      abort.current = op;
                      setBusy(true);
                      let saved = 0;
                      try {
                        await importWrittenFiles(v, files, op.signal, (n) => {
                          saved = n;
                          say(
                            n + " of " + files.length + " written PDFs saved",
                          );
                        });
                        say(saved + " written PDFs saved offline.");
                      } catch {
                        say(
                          "Stopped after " +
                            saved +
                            " files. Check all 17 updates, PDF files and free space. Saved files are kept.",
                        );
                      } finally {
                        abort.current = null;
                        setBusy(false);
                      }
                    }}
                  />
                </label>
              )}
              {originalBridge && books.length > 0 && (
                <label>
                  Add original Urdu PDFs (Grades 2–6)
                  <input
                    type="file"
                    accept="application/pdf"
                    multiple
                    disabled={busy}
                    onChange={async (e) => {
                      const files = Array.from(e.currentTarget.files ?? []);
                      e.currentTarget.value = "";
                      if (!files.length || busy) return;
                      setBusy(true);
                      let saved = 0;
                      try {
                        await importOriginals(books, files, (n) => {
                          saved = n;
                          say(
                            n + " of " + files.length + " original PDFs saved",
                          );
                        });
                        say(saved + " original PDFs saved offline.");
                      } catch {
                        say(
                          "Stopped after " +
                            saved +
                            " files. Check all five Urdu courses, PDF files and free space. Saved files are kept.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
              )}
              {enabled && books.length > 0 && (
                <>
                  <label>
                    Add a signed Urdu reading update
                    <input
                      type="file"
                      accept=".urp"
                      disabled={busy}
                      onChange={async (e) => {
                        const f = e.currentTarget.files?.[0];
                        e.currentTarget.value = "";
                        if (!f || busy) return;
                        const op = new AbortController();
                        abort.current = op;
                        setBusy(true);
                        try {
                          await installExtra(v, f, op.signal, (n) =>
                            say(n + " of " + f.size + " bytes checked"),
                          );
                          say("Urdu reading saved offline.");
                        } catch {
                          say(
                            op.signal.aborted
                              ? "Update cancelled."
                              : "Update rejected. Check the course, file and free space.",
                          );
                        } finally {
                          abort.current = null;
                          setBusy(false);
                        }
                      }}
                    />
                  </label>
                  {abort.current && (
                    <button onClick={() => abort.current?.abort()}>
                      Cancel update
                    </button>
                  )}
                </>
              )}
              {available && !founder && (
                <Downloads
                  v={v}
                  policy={policy}
                  busy={busy}
                  setBusy={setBusy}
                  installed={(course) => {
                    if (public6) setGrade(course[1]);
                    else choose(course);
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
              {public6 ? null : available ? (
                <label>
                  Add a signed practice file
                  <input
                    type="file"
                    // Let Files pick an unregistered .ema type. Admission checks the bytes.
                    accept={
                      Capacitor.getPlatform() === "ios"
                        ? undefined
                        : ".ema,.json"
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
                        if (!dashboard) choose(course);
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
                <p>
                  No approved practice packages are available in this build.
                </p>
              )}
              {Object.entries(state.books).map(([course, item]) => (
                <button
                  disabled={busy}
                  key={course}
                  onClick={async () => {
                    if (
                      !confirm(
                        public6
                          ? "Remove this course? Only a newer approved revision can be downloaded again."
                          : "Remove this course and its files from this profile?",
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
                  Remove{" "}
                  {dashboard
                    ? label(course)
                    : books.includes(item)
                      ? item.data.title
                      : course}
                </button>
              ))}
            </details>
            {!dashboard && <p role="status">{notice}</p>}
            {Object.keys(state.books).length > books.length && (
              <p>Some courses are expired or no longer approved.</p>
            )}
          </section>
        )}
        {reading && notice && <p role="status">{notice}</p>}
        {book && (!dashboard || reading) && (
          <>
            {!dashboard && (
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
            )}
            <label className="languagePick">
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
      </main>
      {book && (!dashboard || reading) && (
        <Reader
          progress={
            enabled
              ? {
                  saved: current.localRounds,
                  record: (unit, n) =>
                    void save((d) => {
                      const item = d.books[book.course];
                      if (item?.digest !== current.digest) return;
                      const done = ((item.localRounds ??= {})[unit] ??= []);
                      if (!done.includes(n)) done.push(n);
                    }),
                }
              : undefined
          }
          key={current.digest}
          completeUrdu={!!upgraded && book.course === "g1-urdu"}
          writtenMath={!!upgraded || writtenRevision(book)}
          book={book}
          localPractice
          showSubject={dashboard}
          studyMedia={current.media}
          resources={(unit, page, locale) =>
            enabled && upgraded && locale === "ur" && !page ? (
              <UrduPages
                vault={v}
                key={unit}
                unit={unit}
                extra={current.extra!}
              />
            ) : (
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
    </div>
  );
}

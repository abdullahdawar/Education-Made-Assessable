import { subjectName } from "./StoryShelf.tsx";
import { batch } from "./founder.ts";
import { holes } from "./batch.ts";
import { StudyPicture } from "./StudyPicture.tsx";
import { Activities } from "./Tiles.tsx";
import { useState } from "react";
import { type Book, type Exercise, language, translate } from "./reader.ts";
import { runProgram } from "./programGrid.ts";
import { Narrator } from "./Narrator.tsx";
import type { Locale } from "./vault.ts";

export function Reader({
  book,
  lang,
  resources,
  progress,
  completeUrdu = false,
  writtenMath = false,
  localPractice = false,
  showSubject = batch,
  studyMedia,
  bookmark,
  mark,
  saved,
  save,
}: {
  book: Book;
  lang: Locale;
  progress?: {
    saved?: Record<string, number[]>;
    record: (unit: string, index: number) => void;
  };
  completeUrdu?: boolean;
  writtenMath?: boolean;
  localPractice?: boolean;
  showSubject?: boolean;
  studyMedia?: import("./practiceMedia.ts").Media;
  resources?: (unit: string, page: string, locale: Locale) => React.ReactNode;
  bookmark?: string;
  mark?: (unit: string, page: string) => void;
  saved?: { unit: string; page: string };
  save?: (id: string) => void;
}) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      book.units.findIndex((u) => u.id === bookmark),
    ),
  );
  const u = book.units[index];
  const activityLang = u.practice?.length
    ? language(u.practice[0].prompt, lang)
    : batch && u.study
      ? language(u.study.illustration.alt, lang)
      : lang;
  const plain = batch && !!u.practice?.length && !u.practice[0].resourceId;
  const practice = !!u.practice?.length && (
    <ReaderPractice
      initial={progress?.saved?.[u.id]}
      record={(n) => progress?.record(u.id, n)}
      key={u.id}
      rounds={u.practice}
      lang={activityLang}
    />
  );
  return (
    <main className="reader" id="reader" tabIndex={-1}>
      <h1>
        {showSubject
          ? "Grade " +
            book.course[1] +
            " · " +
            subjectName(book.course.slice(3), "en")
          : book.title}
      </h1>
      <p>
        {showSubject
          ? "Offline practice · no official credit"
          : "Reading and activities · no assessment credit"}
      </p>
      <label>
        Unit{" "}
        <select
          value={index}
          onChange={(e) => {
            const n = +e.target.value;
            select(n);
            save?.(book.units[n].id);
          }}
        >
          {book.units.map((u, i) => (
            <option key={u.id} value={i}>
              {i + 1}. {translate(u.label, lang)}
            </option>
          ))}
        </select>
      </label>
      <article key={u.id + lang}>
        {batch &&
          !completeUrdu &&
          holes(book.course, u.id).map((pos) => (
            <p key={pos}>
              Urdu lesson {pos + 1} unavailable · missing verified text
            </p>
          ))}
        {batch && !u.practice?.length && (
          <p>No practice activities for this unit.</p>
        )}
        {resources?.(u.id, "", lang)}
        {u.pages.map((p, i) => {
          const locale = language(p.body, lang);
          return (
            <section
              key={p.id}
              lang={locale}
              dir={locale === "en" ? "ltr" : "rtl"}
            >
              {showSubject && locale !== lang && (
                <p lang="en" dir="ltr">
                  Selected language unavailable · showing{" "}
                  {locale === "ur"
                    ? "Urdu"
                    : locale === "en"
                      ? "English"
                      : "Pashto"}
                </p>
              )}
              {showSubject && (
                <small lang="en" dir="ltr">
                  Lesson {i + 1} of {u.pages.length}
                </small>
              )}
              {mark && (
                <div className="pageTools" lang="en" dir="ltr">
                  <span>
                    Lesson {i + 1} of {u.pages.length}
                  </span>
                  <button
                    aria-describedby={"reading-" + i}
                    data-mark={i}
                    onClick={() => mark(u.id, p.id)}
                  >
                    {saved?.unit === u.id && saved.page === p.id
                      ? "✓ Place saved"
                      : "Save my place"}
                  </button>
                </div>
              )}
              <h2
                id={"reading-" + i}
                tabIndex={-1}
                lang={language(p.label, locale)}
                dir={language(p.label, locale) === "en" ? "ltr" : "rtl"}
              >
                {translate(p.label, locale)}
              </h2>
              {(localPractice || !book.course.startsWith("g1-")) && (
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {writtenMath && locale === "ur"
                    ? p.body[locale]!.split(
                        /([+−-]?[0-9]+(?:,[0-9]+)*(?: *[+−=<>×÷-] *[+−-]?[0-9]+(?:,[0-9]+)*)*)/g,
                      ).map((part, i) =>
                        i % 2 ? (
                          <bdi key={i} dir="ltr">
                            {part}
                          </bdi>
                        ) : (
                          part
                        ),
                      )
                    : p.body[locale]}
                </p>
              )}
              {!localPractice && (
                <Narrator
                  readAlong={book.course.startsWith("g1-")}
                  lesson={p.body[locale]!}
                  lang={locale}
                />
              )}
              {resources?.(u.id, p.id, localPractice ? lang : locale)}
            </section>
          );
        })}
        {u.study ? (
          <StudyPicture
            book={book}
            unit={u}
            media={studyMedia}
            lang={
              plain ? language(u.study.illustration.alt, lang) : activityLang
            }
          >
            {plain ? null : practice}
          </StudyPicture>
        ) : (
          practice
        )}
        {plain && practice}
        {u.programs.map((r) => (
          <Robot key={r.id} exercise={r} lang={lang} />
        ))}
      </article>
    </main>
  );
}
function Robot({ exercise, lang }: { exercise: Exercise; lang: Locale }) {
  const [steps, set] = useState<number[]>([]);
  const g = exercise.grid,
    result = runProgram(g, steps);
  return (
    <section>
      <h2 dir="auto">{translate(exercise.prompt, lang)}</h2>
      <div
        dir="ltr"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(" + g.columns + ",1fr)",
          textAlign: "center",
        }}
      >
        {Array.from({ length: g.rows * g.columns }, (_, i) => (
          <span
            key={i}
            style={{
              background: result.visited.includes(i) ? "#d5efea" : "#fff7df",
              margin: 2,
            }}
          >
            {result.position === i
              ? "🤖"
              : g.blocked?.includes(i)
                ? "■"
                : g.goal === i
                  ? "★"
                  : i + 1}
          </span>
        ))}
      </div>
      <p role="status">
        Square {result.position + 1} · Goal {g.goal + 1} ·{" "}
        {result.collision
          ? "Blocked"
          : result.position === g.goal
            ? "Reached the goal!"
            : steps.length + " / " + g.maxBlocks + " blocks"}
      </p>
      {g.commands.map((c, i) => (
        <button
          key={i}
          disabled={steps.length >= g.maxBlocks || result.collision}
          onClick={() => set([...steps, i])}
        >
          {c.direction} × {c.repeat}
        </button>
      ))}
      <button onClick={() => set([])}>Reset</button>
    </section>
  );
}

function ReaderPractice({
  initial,
  record,
  rounds,
  lang,
}: {
  initial?: number[];
  record: (n: number) => void;
  rounds: import("./rounds.ts").ReaderRound[];
  lang: Locale;
}) {
  const [done, set] = useState<number[]>(initial ?? []);
  return (
    <div
      className="practiceCard"
      lang={lang}
      dir={lang === "en" ? "ltr" : "rtl"}
    >
      <p lang="en" dir="ltr">
        Practice only · {done.length}/{rounds.length}
      </p>
      <Activities
        rounds={rounds}
        lang={lang}
        done={done}
        finish={(n) => {
          record(n);
          set((prev) => (prev.includes(n) ? prev : [...prev, n]));
        }}
      />
    </div>
  );
}

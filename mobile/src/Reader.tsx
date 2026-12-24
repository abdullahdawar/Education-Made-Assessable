import { Activities } from "./Tiles.tsx";
import { useState } from "react";
import { type Book, type Exercise, language, translate } from "./reader.ts";
import { runProgram } from "./programGrid.ts";
import { Narrator } from "./Narrator.tsx";
import type { Locale } from "./vault.ts";

export function Reader({
  book,
  lang,
  bookmark,
  save,
}: {
  book: Book;
  lang: Locale;
  bookmark?: string;
  save?: (id: string) => void;
}) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      book.units.findIndex((u) => u.id === bookmark),
    ),
  );
  const u = book.units[index];
  return (
    <main>
      <h1>{book.title}</h1>
      <p>Reading and activities · no assessment credit</p>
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
        {u.pages.map((p) => {
          const locale = language(p.body, lang);
          return (
            <section
              key={p.id}
              lang={locale}
              dir={locale === "en" ? "ltr" : "rtl"}
            >
              <h2>{translate(p.label, locale)}</h2>
              <p style={{ whiteSpace: "pre-wrap" }}>{p.body[locale]}</p>
              <Narrator lesson={p.body[locale]!} lang={locale} />
            </section>
          );
        })}
        {!!u.practice?.length && (
          <ReaderPractice
            key={u.id}
            rounds={u.practice}
            lang={language(u.practice[0].prompt, lang)}
          />
        )}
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
  rounds,
  lang,
}: {
  rounds: import("./rounds.ts").Round[];
  lang: Locale;
}) {
  const [done, set] = useState<number[]>([]);
  return (
    <div lang={lang} dir={lang === "en" ? "ltr" : "rtl"}>
      <p>
        Practice only · {done.length}/{rounds.length}
      </p>
      <Activities
        rounds={rounds}
        lang={lang}
        done={done}
        finish={(n) => set((prev) => (prev.includes(n) ? prev : [...prev, n]))}
      />
    </div>
  );
}

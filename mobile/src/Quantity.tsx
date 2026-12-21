import { useState } from "react";
import type { Locale } from "./vault.ts";

export type Task = {
  mode: "tray" | "rearrange" | "names" | "order" | "quick" | "estimate";
  count: number;
  choices: number[];
  object?: "seed" | "leaf" | "gem";
};
const labels = {
  en: {
    tray: "Count the objects",
    rearrange: "Rearrange the objects",
    names: "Match names",
    order: "Number trail",
    quick: "Quick looks",
    estimate: "Estimate and count",
    mark: "Mark each object once",
    check: "Check estimate",
    retry: "Try again",
    yes: "Correct!",
    next: "Next activity",
  },
  ps: {
    tray: "شیان وشمېرئ",
    rearrange: "د شیانو ځایونه بدل کړئ",
    names: "نومونه سره برابر کړئ",
    order: "د شمېرو لړۍ",
    quick: "چټک نظر",
    estimate: "اټکل او شمېرنه",
    mark: "هر شی یو ځل په نښه کړئ",
    check: "اټکل وګورئ",
    retry: "بیا هڅه وکړئ",
    yes: "سمه ده!",
    next: "بل تمرین",
  },
};
export function Quantity({
  tasks,
  lang,
  names,
  done,
  finish,
}: {
  done: number[];
  finish: (n: number) => void;
  tasks: Task[];
  lang: Locale;
  names?: string[];
}) {
  const [index, set] = useState(() =>
    Math.max(
      0,
      tasks.findIndex((_, i) => !done.includes(i)),
    ),
  );
  const copy = labels[lang === "ps" ? "ps" : "en"];
  return (
    <div className="quantity">
      <label>
        {lang === "ps" ? "تمرین" : "Discovery"}{" "}
        <select value={index} onChange={(e) => set(+e.target.value)}>
          {tasks.map((r, i) => (
            <option key={i} value={i}>
              {done.includes(i) ? "✓ " : ""}
              {i + 1}. {copy[r.mode]}
            </option>
          ))}
        </select>
      </label>
      <Trial
        finish={() => finish(index)}
        key={index}
        task={tasks[index]}
        lang={lang}
        names={names}
        next={() => set((index + 1) % tasks.length)}
      />
    </div>
  );
}
function Trial({
  task,
  lang,
  names,
  next,
  finish,
}: {
  finish: () => void;
  task: Task;
  lang: Locale;
  names?: string[];
  next: () => void;
}) {
  const [moved, move] = useState(false),
    [marked, mark] = useState<number[]>([]),
    [estimate, guess] = useState(""),
    [saved, keep] = useState(""),
    [result, report] = useState<boolean>();
  const { count, mode } = task;
  const copy = labels[lang === "ps" ? "ps" : "en"];
  const fmt = new Intl.NumberFormat(
    lang === "ps" ? "ps-AF-u-nu-arabext" : "en",
  );
  const canAnswer =
    (mode !== "rearrange" || moved) && (mode !== "estimate" || !!saved);
  const die = mode === "quick" && count <= 6 && count % 2 === 1;
  const pattern = die ? [[4], [0, 4, 8], [0, 2, 4, 6, 8]][(count - 1) / 2] : [];
  return (
    <>
      <h3>{copy[mode]}</h3>
      {mode === "order" ? (
        <bdi dir="ltr">
          {fmt.format(count - 1)} · ___ · {fmt.format(count + 1)}
        </bdi>
      ) : mode === "names" ? (
        <bdi>{fmt.format(count)}</bdi>
      ) : mode === "quick" ? (
        <div
          className="dot-model"
          style={{
            gridTemplateColumns: die ? "repeat(3,1fr)" : "repeat(5,1fr)",
          }}
          role="img"
          aria-label={
            fmt.format(count) + " " + (lang === "ps" ? "ټکي" : "dots")
          }
        >
          {Array.from({ length: die ? 9 : 10 }, (_, i) => (
            <span key={i}>
              {(die ? pattern.includes(i) : i < count) ? "●" : "○"}
            </span>
          ))}
        </div>
      ) : (
        <>
          <div
            className="counters"
            style={{
              gridTemplateColumns: "repeat(" + (moved ? 3 : 5) + ",1fr)",
            }}
          >
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                aria-label={copy.mark + " " + fmt.format(i + 1)}
                aria-pressed={marked.includes(i)}
                disabled={mode === "estimate" && !saved}
                onClick={() =>
                  mark(
                    marked.includes(i)
                      ? marked.filter((j) => j !== i)
                      : [...marked, i],
                  )
                }
              >
                {task.object === "leaf"
                  ? "🍃"
                  : task.object === "gem"
                    ? "◆"
                    : "●"}
              </button>
            ))}
          </div>
          {mode === "rearrange" && (
            <button
              onClick={() => {
                move(true);
                mark([]);
              }}
            >
              {copy.rearrange}
            </button>
          )}
          {mode === "estimate" && !saved ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                keep(estimate);
              }}
            >
              <input
                required
                inputMode="numeric"
                aria-label={copy.estimate}
                pattern="[0-9۰-۹٠-٩]{1,2}"
                value={estimate}
                onChange={(e) => guess(e.target.value)}
              />
              <button>{copy.check}</button>
            </form>
          ) : (
            <p>
              {saved && copy.estimate + " · " + saved + " / "}
              {copy.mark} · {fmt.format(marked.length)}
            </p>
          )}
        </>
      )}
      <div className="options">
        {task.choices.map((n) => (
          <button
            key={n}
            disabled={!canAnswer || result === true}
            onClick={() => {
              report(n === count);
              if (n === count) finish();
            }}
          >
            {mode === "names" ? names?.[n] : fmt.format(n)}
          </button>
        ))}
      </div>
      <span role="status">
        {result === undefined
          ? ""
          : result
            ? copy.yes
            : copy.retry +
              " · " +
              (mode === "names" || mode === "order" ? copy[mode] : copy.mark)}
      </span>
      {result && <button onClick={next}>{copy.next}</button>}
    </>
  );
}

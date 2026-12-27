import { useRef, useState } from "react";
import { translate } from "./reader.ts";
import { position, response, type ReaderRound as Round } from "./rounds.ts";
import type { Locale } from "./vault.ts";

export function Tiles({
  round: r,
  lang,
  submit,
  busy = false,
  finish,
}: {
  round: Round;
  lang: Locale;
  submit?: (choice: string) => Promise<void>;
  busy?: boolean;
  finish?: () => void;
}) {
  const [picked, set] = useState<number[]>([]);
  const [result, report] = useState<"success" | "retry" | "">("");
  const check = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const g = r.grid;
  const tr = (value: Round["prompt"]) => translate(value, lang);
  const complete = picked.length === r.take;
  return (
    <div className="tiles">
      {!submit && <p>{tr(r.prompt)}</p>}
      {g && (
        <div
          className="board"
          dir="ltr"
          role="img"
          aria-label={`Position ${position(g, picked) + 1}, goal ${g.goal + 1}, blocked ${g.blocked + 1}`}
        >
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              {i === g.blocked
                ? "×"
                : i === position(g, picked)
                  ? "●"
                  : i === g.goal
                    ? "★"
                    : "·"}
            </span>
          ))}
        </div>
      )}
      <p aria-live="polite">
        {picked.length}/{r.take} ·{" "}
        {picked.map((i) => tr(r.tiles[i])).join(" → ")}
      </p>
      {r.tiles.map((tile, i) => (
        <button
          type="button"
          ref={i === 0 ? first : undefined}
          data-tile={i}
          key={i}
          disabled={busy || complete}
          onClick={(event) => {
            if (!submit && !event.detail && picked.length + 1 === r.take)
              requestAnimationFrame(() => check.current?.focus());
            report("");
            set([...picked, i]);
          }}
        >
          {tr(tile)}
        </button>
      ))}
      <div>
        <button
          lang="en"
          disabled={busy || !picked.length}
          onClick={() => {
            set(picked.slice(0, -1));
            report("");
          }}
        >
          Undo
        </button>
        <button
          lang="en"
          ref={check}
          disabled={busy || !complete}
          onClick={async (event) => {
            const value = response(r, picked);
            if (submit) await submit(value);
            else {
              if (!event.detail)
                requestAnimationFrame(() => first.current?.focus());
              if (value === response(r, r.solution)) finish?.();
              report(value === response(r, r.solution) ? "success" : "retry");
            }
            set([]);
          }}
        >
          {submit ? "Save answer" : "Check activity"}
        </button>
      </div>
      <p role="status" aria-atomic="true" data-feedback={result}>
        {result && (
          <>
            <svg
              className="feedbackIcon"
              aria-hidden="true"
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={
                  result === "success"
                    ? "m5 17 7 7 15-17M7 4v7M3.5 7.5h7M25 20v7M21.5 23.5h7"
                    : "M13 23c0-5-5-5-5-11a8 8 0 0 1 16 0c0 6-5 6-5 11zM14 28h4M2 12h2m24 0h2M4 3l2 2m20 0 2-2"
                }
              />
            </svg>
            <strong lang="en" dir="ltr">
              {result === "success"
                ? r.explain
                  ? "Correct! Well done."
                  : "Correct!"
                : "Try again. Here’s a hint."}
            </strong>{" "}
            {result === "retry" ? (
              <bdi lang={lang}>{tr(r.hint)}</bdi>
            ) : (
              r.explain && <bdi lang={lang}>{tr(r.explain)}</bdi>
            )}
          </>
        )}
      </p>
    </div>
  );
}
export function Activities({
  done,
  finish,
  rounds,
  lang,
}: {
  done: number[];
  finish: (n: number) => void;
  rounds: Round[];
  lang: Locale;
}) {
  const [index, set] = useState(() =>
    Math.max(
      0,
      rounds.findIndex((_, i) => !done.includes(i)),
    ),
  );
  return (
    <div className="activities">
      <label lang="en">
        Activity{" "}
        <select value={index} onChange={(e) => set(Number(e.target.value))}>
          {rounds.map((r, i) => (
            <option key={r.id} value={i}>
              {done.includes(i) ? "✓ " : ""}
              {i + 1} / {rounds.length}
            </option>
          ))}
        </select>
      </label>
      <Tiles
        round={rounds[index]}
        lang={lang}
        key={rounds[index].id}
        finish={() => finish(index)}
      />
      {done.includes(index) && index + 1 < rounds.length && (
        <button
          lang={lang === "ps" ? "ps" : "en"}
          onClick={() => set(index + 1)}
        >
          {lang === "ps" ? "بل تمرین" : "Next activity"}
        </button>
      )}
    </div>
  );
}

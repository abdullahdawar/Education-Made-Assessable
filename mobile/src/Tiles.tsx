import { useState } from "react";
import { translate } from "./reader.ts";
import { position, response, type Round } from "./rounds.ts";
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
  const [result, report] = useState("");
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
          data-tile={i}
          key={i}
          disabled={busy || complete}
          onClick={() => {
            report("");
            set([...picked, i]);
          }}
        >
          {tr(tile)}
        </button>
      ))}
      <div>
        <button
          disabled={busy || !picked.length}
          onClick={() => {
            set(picked.slice(0, -1));
            report("");
          }}
        >
          Undo
        </button>
        <button
          disabled={busy || !complete}
          onClick={async () => {
            const value = response(r, picked);
            if (submit) await submit(value);
            else {
              if (value === response(r, r.solution)) finish?.();
              report(
                value === response(r, r.solution)
                  ? "Correct! " + tr(r.explain)
                  : "Try again · " + tr(r.hint),
              );
            }
            set([]);
          }}
        >
          {submit ? "Save answer" : "Check activity"}
        </button>
      </div>
      <p role="status">{result}</p>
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
      <label>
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
        <button onClick={() => set(index + 1)}>
          {lang === "ps" ? "بل تمرین" : "Next activity"}
        </button>
      )}
    </div>
  );
}

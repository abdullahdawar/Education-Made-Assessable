/// <reference types="vite/client" />
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";
import { browserStore, sqlStore } from "./store.ts";
import { install } from "./service.ts";
import { pack } from "./course.ts";
import "./style.css";
import { Portal } from "./Portal.tsx";
import { dec, type Course, type Locale } from "./vault.ts";
import { Narrator } from "./Narrator.tsx";
async function open() {
  if (!Capacitor.isNativePlatform()) return browserStore();
  const manager = new SQLiteConnection(CapacitorSQLite);
  const db = await manager.createConnection(
    "ema_v3_pilot",
    false,
    "no-encryption",
    1,
    false,
  );
  await db.open();
  return sqlStore(db);
}
export function Practice({
  app,
  lang = "en",
  files = {},
}: {
  app: {
    course: Course;
    positions?: Record<string, number>;
    savePosition?: (id: string, n: number) => void;
    pending: unknown[];
    completed: Set<string>[];
    unlocked: (i: number) => boolean;
    submit: (unit: string, form: string, choice: string) => Promise<number>;
  };
  lang?: Locale;
  files?: Record<string, string>;
}) {
  const [index, select] = useState(0),
    [count, set] = useState(0),
    [spread, move] = useState(false),
    [feedback, report] = useState(""),
    [busy, saving] = useState(false),
    [steps, step] = useState(0);
  const unit = app.course.units[index];
  const local = unit.translations?.[lang] ?? unit;
  const items = unit.activity?.items;
  const [chosen, choose] = useState("");
  const tracks = unit.recordings?.filter((r) => r.lang === lang) ?? [];
  const track = tracks.find((r) => r.path === chosen) ?? tracks[0];
  return (
    <main>
      <header>
        EMA / {app.course.title}
        <small>{app.pending.length} saved locally</small>
      </header>
      <nav>
        {app.course.units.map((u, i) => (
          <button
            key={u.id}
            aria-pressed={index === i}
            disabled={busy || !app.unlocked(i)}
            onClick={() => {
              window.speechSynthesis?.cancel();
              select(i);
              step(0);
              set(0);
              move(false);
              report("");
            }}
          >
            {i + 1}. {u.translations?.[lang]?.title ?? u.title}{" "}
            {app.unlocked(i) ? "" : "🔒"}
          </button>
        ))}
      </nav>
      <section>
        <h1>{local.title}</h1>
        <p>{local.lesson}</p>
        {tracks.length > 1 && (
          <select
            aria-label="Recording"
            value={track?.path}
            onChange={(e) => choose(e.target.value)}
          >
            {tracks.map((t) => (
              <option key={t.path} value={t.path}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <Narrator
          recording={
            track
              ? {
                  blob: new Blob([dec(files[track.path])], {
                    type: "audio/wav",
                  }),
                  source: track.source,
                  digest: track.digest,
                  position: app.positions?.[track.digest] ?? 0,
                  save: (n) => app.savePosition?.(track.digest, n),
                }
              : undefined
          }
          key={unit.id + lang}
          lang={local === unit ? "en" : lang}
          lesson={local.lesson}
        />
        {unit.illustration && (
          <img
            alt={local.title}
            src={
              "data:image/" +
              (unit.illustration.endsWith(".png") ? "png" : "jpeg") +
              ";base64," +
              files[unit.illustration].replaceAll("-", "+").replaceAll("_", "/")
            }
          />
        )}
        {unit.notes && (
          <details>
            <summary>Lesson notes</summary>
            {new TextDecoder().decode(dec(files[unit.notes]))}
          </details>
        )}
        <h2>Try it</h2>
        {items ? (
          <div>
            {unit.challenge}
            <p>{items.slice(0, steps).join(" → ")}</p>
            {[...items].reverse().map((item, i) => (
              <button
                key={i}
                onClick={() => step(items[steps] === item ? steps + 1 : 0)}
              >
                {item}
              </button>
            ))}
            {steps === items.length && "Well done!"}
          </div>
        ) : (
          <>
            {" "}
            {unit.challenge}
            <div
              className={spread ? "dots spread" : "dots"}
              role="img"
              aria-label={count + " dots"}
            >
              {Array.from({ length: count }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <button disabled={!count} onClick={() => set(count - 1)}>
              − Remove
            </button>{" "}
            <button disabled={count === 20} onClick={() => set(count + 1)}>
              + Add
            </button>{" "}
            <button onClick={() => move(!spread)}>Move dots</button>
            <p aria-live="polite">
              {count} {count === 1 ? "dot" : "dots"}{" "}
              {count === unit.target ? "· You made it!" : ""}
            </p>
          </>
        )}
      </section>
      <section>
        <h2>Practice · {app.completed[index].size}/2</h2>
        <p>Finish both sets to complete this unit. You can try again.</p>
        {unit.forms.map((f) => (
          <fieldset key={f.id}>
            <legend>
              {app.completed[index].has(f.id) ? "✓ " : ""}
              {f.question}
            </legend>
            {f.choices.map((c) => (
              <button
                key={c}
                disabled={busy}
                onClick={async () => {
                  saving(true);
                  try {
                    report(
                      (await app.submit(unit.id, f.id, c))
                        ? "Correct! Saved."
                        : "Saved. Try counting again.",
                    );
                  } catch {
                    report("Could not save. Check device storage.");
                  } finally {
                    saving(false);
                  }
                }}
              >
                {c}
              </button>
            ))}
          </fieldset>
        ))}
        <strong role="status">
          {feedback} {app.completed[index].size === 2 ? "Unit complete!" : ""}
        </strong>
      </section>
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
window.speechSynthesis?.getVoices();
if (new URLSearchParams(location.search).has("demo"))
  open()
    .then((store) => install(store, pack))
    .then((app) => root.render(<Practice app={app} />))
    .catch(() =>
      root.render(
        <p>
          Cannot open local practice. Keep your app data and check available
          storage.
        </p>,
      ),
    );
else root.render(<Portal />);
if (
  !Capacitor.isNativePlatform() &&
  "serviceWorker" in navigator &&
  import.meta.env.PROD
)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() =>
      window.alert("Offline startup unavailable. Reconnect and reload."),
    );

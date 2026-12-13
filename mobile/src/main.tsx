/// <reference types="vite/client" />
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";
import { browserStore, sqlStore } from "./store.ts";
import { install } from "./service.ts";
import { pack } from "./course.ts";
import "./style.css";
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
function Practice({ app }: { app: Awaited<ReturnType<typeof install>> }) {
  const [index, select] = useState(0),
    [count, set] = useState(0),
    [spread, move] = useState(false),
    [feedback, report] = useState(""),
    [busy, saving] = useState(false),
    [audio, message] = useState("");
  const unit = app.course.units[index];
  function listen() {
    const synth = window.speechSynthesis;
    const voice = synth
      ?.getVoices()
      .find((v) => v.localService && /^en/i.test(v.lang));
    if (!voice)
      return message("Install a local English voice to listen offline.");
    synth.cancel();
    const speech = new SpeechSynthesisUtterance(unit.lesson);
    speech.voice = voice;
    speech.onerror = () =>
      message("Playback unavailable. Check your local voice.");
    message("");
    synth.speak(speech);
  }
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
              set(0);
              move(false);
              report("");
              message("");
            }}
          >
            {i + 1}. {u.title} {app.unlocked(i) ? "" : "🔒"}
          </button>
        ))}
      </nav>
      <section>
        <h1>{unit.title}</h1>
        <p>{unit.lesson}</p>
        <button onClick={listen}>▶ Listen</button>{" "}
        <button onClick={() => window.speechSynthesis?.cancel()}>Stop</button>
        <small role="status">{audio}</small>
        <h2>Try it</h2>
        {unit.challenge}
        <div
          className={spread ? "dots spread" : "dots"}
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

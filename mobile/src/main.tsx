/// <reference types="vite/client" />
import { founder, until } from "./founder.ts";
import { Activities, Tiles } from "./Tiles.tsx";
import { translate } from "./reader.ts";
import { Quantity } from "./Quantity.tsx";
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
    review?: (
      unit: string,
      check: number,
      response: string,
      language: Locale,
    ) => Promise<void>;
    activities?: Record<string, number[]>;
    finish?: (key: string, n: number) => Promise<void>;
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
  const locale = local === unit ? "en" : lang;
  const docs = unit.documents?.[locale];
  const items = unit.activity?.items;
  const activityKey = [app.course.course, app.course.revision, unit.id].join(
    ":",
  );
  const done = app.activities?.[activityKey] ?? [];
  const progress = {
    done,
    finish: (n: number) => {
      if (!done.includes(n)) void app.finish?.(activityKey, n);
    },
  };
  const total = unit.tasks?.length ?? unit.rounds?.length;
  async function answer(id: string, value: string) {
    saving(true);
    try {
      report(
        (await app.submit(unit.id, id, value))
          ? "Correct! Saved."
          : "Saved. Try again.",
      );
    } catch {
      report("Could not save. Check device storage.");
    } finally {
      saving(false);
    }
  }
  const [chosen, choose] = useState("");
  const tracks = unit.recordings?.filter((r) => r.lang === lang) ?? [];
  const track = tracks.find((r) => r.path === chosen) ?? tracks[0];
  return (
    <main dir={locale === "en" ? "ltr" : "rtl"} lang={locale}>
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
        {locale !== lang && (
          <small lang="en" dir="ltr">
            English fallback · translation unavailable
          </small>
        )}
        <p className="lesson">{local.lesson}</p>
        {unit.numberNames?.[locale]?.map((s, i) => (
          <span className="nameCard" key={i}>
            <bdi>{i}</bdi> · {s}
          </span>
        ))}
        {unit.models?.map((model, i) => (
          <div
            key={i}
            dir="ltr"
            className="dot-model"
            role="img"
            aria-label={
              model.filled.length + (locale === "ps" ? " ټکي" : " dots")
            }
            style={{ gridTemplateColumns: "repeat(" + model.columns + ",1fr)" }}
          >
            {Array.from({ length: model.cells }, (_, k) => (
              <span key={k}>{model.filled.includes(k) ? "●" : "○"}</span>
            ))}
          </div>
        ))}
        {docs && (
          <div className="documents">
            {[
              ["Notes PDF", docs.notes],
              ["Homework PDF", docs.homework],
            ].map(([label, path]) => (
              <a
                key={path}
                download={path}
                href={
                  "data:application/pdf;base64," +
                  files[path].replaceAll("-", "+").replaceAll("_", "/")
                }
              >
                {label}
              </a>
            ))}
          </div>
        )}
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
            alt={unit.alt?.[locale] ?? local.title}
            src={
              "data:image/" +
              (unit.illustration.endsWith(".svg")
                ? "svg+xml"
                : unit.illustration.endsWith(".png")
                  ? "png"
                  : "jpeg") +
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
        {unit.checks && app.review && (
          <details key={activityKey + locale} className="review">
            <summary>Lesson checks · local teacher review</summary>
            <p>
              No automatic marks. Show these responses to your teacher on this
              device.
            </p>
            {unit.checks.map(
              (q, i) =>
                q[locale] && (
                  <form
                    key={i}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const field = form.elements.namedItem(
                        "response",
                      ) as HTMLTextAreaElement;
                      saving(true);
                      try {
                        await app.review!(unit.id, i, field.value, locale);
                        form.reset();
                        report("Saved for teacher review on this device.");
                      } catch {
                        report(
                          "Could not save. Check your response and available storage.",
                        );
                      } finally {
                        saving(false);
                      }
                    }}
                  >
                    <label>
                      {q[locale]}
                      <textarea
                        disabled={busy}
                        name="response"
                        required
                        maxLength={2000}
                      />
                    </label>
                    <button disabled={busy}>Save for review</button>
                  </form>
                ),
            )}
          </details>
        )}
        <h2>Try it</h2>
        {total && (
          <p className="progress">
            {locale === "ps" ? "بشپړ شوي تمرینونه" : "Activities completed"}{" "}
            <bdi>
              {done.length}/{total}
            </bdi>
          </p>
        )}
        {unit.tasks && (
          <Quantity
            {...progress}
            key={unit.id}
            tasks={unit.tasks}
            lang={locale}
            names={unit.numberNames?.[locale]}
          />
        )}
        {unit.rounds ? (
          <Activities
            {...progress}
            key={unit.id}
            lang={locale}
            rounds={unit.rounds}
          />
        ) : items ? (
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
        <p>
          Offline practice only. Finish two different sets to complete this
          unit. You can try again.
        </p>
        {unit.forms.map((f) => {
          const tray = f.task === undefined ? undefined : unit.tasks?.[f.task];
          const round = f.round
            ? unit.rounds?.find((r) => r.id === f.round)
            : undefined;
          return (
            <fieldset
              key={unit.id + ":" + f.id}
              lang={round || tray ? locale : "en"}
              dir={(round || tray) && locale !== "en" ? "rtl" : "ltr"}
            >
              <legend>
                {app.completed[index].has(f.id) ? "✓ " : ""}
                {round
                  ? translate(round.prompt, locale)
                  : tray && locale === "ps"
                    ? "شیان وشمېرئ"
                    : f.question}
              </legend>
              {tray && <p dir="ltr">{"● ".repeat(tray.count)}</p>}
              {!round && !tray && locale !== "en" && (
                <small>English practice</small>
              )}
              {round ? (
                <Tiles
                  round={round}
                  lang={locale}
                  busy={busy}
                  submit={(c) => answer(f.id, c)}
                />
              ) : (
                f.choices.map((c) => (
                  <button
                    key={c}
                    disabled={busy}
                    onClick={() => answer(f.id, c)}
                  >
                    {c}
                  </button>
                ))
              )}
            </fieldset>
          );
        })}
        <strong role="status">
          {feedback} {app.completed[index].size === 2 ? "Unit complete!" : ""}
        </strong>
      </section>
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
window.speechSynthesis?.getVoices();
// The development fixture has local forms and must never ship in a build.
if (founder || import.meta.env.MODE === "founder-bootstrap") {
  const bootstrap = import.meta.env.MODE === "founder-bootstrap";
  import("./founderDevice.ts")
    .then((m) => m.authorizeDevice(bootstrap))
    .then((id) => {
      if (bootstrap) {
        root.render(
          <main>
            Founder device commitment only{" "}
            <p style={{ overflowWrap: "anywhere" }}>{id}</p>
          </main>,
        );
        return;
      }
      function expire() {
        if (Date.now() >= until * 1000)
          root.render(<main>Private test expired.</main>);
      }
      window.addEventListener("pageshow", expire);
      document.addEventListener("visibilitychange", expire);
      window.setTimeout(expire, Math.max(0, until * 1000 - Date.now() + 1));
      if (
        import.meta.env.MODE === "founder-batch" &&
        import.meta.env.VITE_FOUNDER_RESET_BUNDLE
      ) {
        return import("./FounderReset.tsx").then(({ FounderReset }) => {
          if (Date.now() < until * 1000)
            root.render(
              <FounderReset>
                <Portal />
              </FounderReset>,
            );
        });
      }
      root.render(<Portal />);
    })
    .catch(() =>
      root.render(<main>Private test unavailable on this device.</main>),
    );
} else if (
  import.meta.env.DEV &&
  new URLSearchParams(location.search).has("demo")
)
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
  !founder &&
  import.meta.env.MODE !== "founder-bootstrap" &&
  !Capacitor.isNativePlatform() &&
  "serviceWorker" in navigator &&
  import.meta.env.PROD
)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() =>
      window.alert("Offline startup unavailable. Reconnect and reload."),
    );

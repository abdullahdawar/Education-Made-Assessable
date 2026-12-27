import { useEffect, useRef, useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { SecureStorage } from "@aparajita/capacitor-secure-storage";
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";
import { openDB, deleteDB } from "idb";
import { batch, until } from "./founder.ts";
import { ensure, hash } from "./vault.ts";
import { checkTargetBundle, profileKeys } from "./resetChecks.ts";

const sql = "ema_integrated",
  media = "ema-practice-media";
const receipt = "founder-reset." + import.meta.env.VITE_FOUNDER_DIGEST;
const fresh = () =>
  ensure(
    batch && Date.now() < until * 1000 && Capacitor.getPlatform() === "ios",
  );
async function identity() {
  fresh();
  const bridge = (
    window as Window & {
      webkit?: {
        messageHandlers?: {
          emaCourseInbox?: {
            postMessage: (
              s: string,
            ) => Promise<{ bundle: string; launch: string }>;
          };
        };
      };
    }
  ).webkit?.messageHandlers?.emaCourseInbox;
  ensure(bridge);
  const { bundle, launch } = await bridge.postMessage("founder-reset-target");
  checkTargetBundle(import.meta.env.VITE_FOUNDER_RESET_BUNDLE, bundle, launch);
  return launch;
}
async function mediaExists() {
  const entry = (await indexedDB.databases()).find((d) => d.name === media);
  if (!entry) return false;
  ensure(entry.version === 1);
  return true;
}
async function checkMedia() {
  if (!(await mediaExists())) return false;
  const db = await openDB(media);
  try {
    ensure(
      db.version === 1 &&
        db.objectStoreNames.length === 1 &&
        db.objectStoreNames[0] === "assets",
    );
    const tx = db.transaction("assets");
    ensure(
      tx.store.keyPath === null &&
        !tx.store.autoIncrement &&
        !tx.store.indexNames.length,
    );
    await tx.done;
    return true;
  } finally {
    db.close();
  }
}
const names = async () => (await SecureStorage.keys(false)).sort();
const fingerprint = async (keys: string[]) => hash(JSON.stringify(keys));
async function absent(keep: string) {
  const manager = new SQLiteConnection(CapacitorSQLite);
  ensure((await manager.isDatabase(sql)).result === false);
  ensure(!(await mediaExists()));
  ensure((await fingerprint(await names())) === keep);
}

// Only mounted after normal device and signed index authorization, before Portal.
// Never reconcile/close another connection. A pre-existing native handle rejects creation.
async function erase(launch: string) {
  ensure((await identity()) === launch && !localStorage.getItem(receipt));
  const manager = new SQLiteConnection(CapacitorSQLite);
  ensure((await manager.isDatabase(sql)).result === true);
  const db = await manager.createConnection(
    sql,
    false,
    "no-encryption",
    1,
    false,
  );
  let keep = "";
  try {
    await db.open();
    const tables = (
      await db.query(
        "SELECT sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'",
      )
    ).values;
    ensure(
      tables?.length === 1 &&
        tables[0].sql ===
          "CREATE TABLE profiles(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, body TEXT NOT NULL)",
    );
    const rows = (
      await db.query(
        "SELECT CASE WHEN length(id)=64 AND id NOT GLOB '*[^a-f0-9]*' AND seq>0 AND json_extract(body,'$.id')=id AND json_extract(body,'$.seq')=seq THEN json_extract(body,'$.salt') END AS salt FROM profiles",
      )
    ).values;
    ensure(rows);
    const keys = profileKeys(rows as { salt: unknown }[], await names());
    const hasMedia = await checkMedia();
    keep = await fingerprint(keys.keep);
    ensure(
      (await identity()) === launch && document.visibilityState === "visible",
    );
    localStorage.setItem(receipt, JSON.stringify({ launch, keep }));
    if (hasMedia) await deleteDB(media);
    ensure(!(await mediaExists()));
    for (const k of keys.remove) ensure(await SecureStorage.remove(k, false));
    ensure((await fingerprint(await names())) === keep);
    await db.delete();
  } finally {
    await manager.closeConnection(sql, false);
  }
  await absent(keep);
}
type Phase =
  | "checking"
  | "ready"
  | "confirm"
  | "working"
  | "restart"
  | "done"
  | "failed"
  | "open";
export function FounderReset({ children }: { children: ReactNode }) {
  const [phase, set] = useState<Phase>("checking");
  const [word, type] = useState("");
  const launch = useRef(""),
    started = useRef(false);
  useEffect(() => {
    async function check() {
      launch.current = await identity();
      const raw = localStorage.getItem(receipt);
      if (raw === "done") return set("open");
      if (!raw) return set("ready");
      const prior = JSON.parse(raw);
      ensure(/^[0-9a-f]{64}$/.test(prior.keep));
      if (prior.launch === launch.current) return set("restart");
      await absent(prior.keep);
      localStorage.setItem(receipt, "done");
      set("done");
    }
    void check().catch(() => set("failed"));
  }, []);
  if (phase === "open") return children;
  return (
    <main className="story welcome">
      <section>
        <h1>Founder QA · Local storage</h1>
        {phase === "ready" && (
          <>
            <p>Only this private test app on this iPhone is affected.</p>
            <button onClick={() => set("open")}>
              Keep data and open profiles
            </button>
            <button onClick={() => set("confirm")}>Reset test data…</button>
          </>
        )}
        {phase === "confirm" && (
          <>
            <p id="loss">
              This permanently erases all local test profiles, saved courses and
              progress in EMA Founder QA on this iPhone. This cannot be undone.
              The device pairing stays in place.
            </p>
            <label>
              Type ERASE to confirm
              <input
                autoComplete="off"
                autoCorrect="off"
                aria-describedby="loss"
                value={word}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            <button
              onClick={() => {
                type("");
                set("ready");
              }}
            >
              Cancel
            </button>
            <button
              disabled={word !== "ERASE"}
              style={{ background: "#89252c", color: "white" }}
              onClick={() => {
                if (started.current || word !== "ERASE") return;
                started.current = true;
                set("working");
                void erase(launch.current)
                  .then(() => set("restart"))
                  .catch(() => set("failed"));
              }}
            >
              Erase all Founder QA data
            </button>
          </>
        )}
        <p role="status">
          {phase === "checking"
            ? "Checking device…"
            : phase === "working"
              ? "Erasing local test data. Keep this app open."
              : phase === "restart"
                ? "Close this app from the app switcher and open it again to verify the reset."
                : phase === "done"
                  ? "Reset verified. No profiles or courses remain. Keep your new name and passphrase safe."
                  : phase === "failed"
                    ? "Reset could not be verified. Stop here and contact the test coordinator."
                    : ""}
        </p>
        {phase === "done" && (
          <button onClick={() => set("open")}>Continue to profiles</button>
        )}
      </section>
    </main>
  );
}

import { openDB } from "idb";
import { Capacitor } from "@capacitor/core";
import {
  SecureStorage,
  KeychainAccess,
} from "@aparajita/capacitor-secure-storage";
import { SQLiteConnection, CapacitorSQLite } from "@capacitor-community/sqlite";
import type { pack } from "./course.ts";

type Base = typeof pack;
type Unit = Base["units"][number];
export type Locale = "en" | "ur" | "ps";
export type Course = Omit<Base, "units"> & {
  units: (Omit<Unit, "forms"> & {
    forms: (Unit["forms"][number] & { version?: number })[];
    translations?: Partial<Record<Locale, { lesson: string; title: string }>>;
    illustration?: string;
    notes?: string;
    recordings?: {
      lang: Locale;
      path: string;
      digest: string;
      source: string;
      name: string;
    }[];
    activity?: { type: "sequence"; items: string[] };
  })[];
};
export type EventData = {
  id: string;
  course: string;
  revision: number;
  unit: string;
  form: string;
  version: number;
  choice: string;
};
export type Entry = { event: EventData; score: number; status: string };
export type Session = {
  learnerId: string;
  accessToken: string;
  refreshToken: string;
  deviceId: string;
  key: string;
};
export type Release = {
  data: Course;
  digest: string;
  files: Record<string, string>;
};
export type State = {
  schema: 2;
  books: Record<
    string,
    {
      data: import("./reader.ts").Book;
      digest: string;
      files: Record<string, string>;
    }
  >;
  session: Session;
  history: Entry[];
  cursor: string;
  courses: Record<string, Release[]>;
  chunks: Record<string, string>;
  attempts: number;
  retry: number;
  positions: Record<string, number>;
};
export const utf = (s: string) => new TextEncoder().encode(s);
export function enc(bytes: Uint8Array) {
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export const dec = (s: string) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
export const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export async function hash(data: string | Uint8Array<ArrayBuffer>) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        typeof data === "string" ? utf(data) : data,
      ),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export function ensure(ok: unknown): asserts ok {
  if (!ok) throw Error("Verification failed");
}
type Row = {
  id: string;
  seq: number;
  salt: string;
  iv: string;
  cipher: string;
};
export interface Storage {
  read: (id: string) => Promise<Row | undefined>;
  write: (row: Row) => Promise<void>;
}
async function connect(): Promise<Storage> {
  if (!Capacitor.isNativePlatform()) {
    const db = await openDB("ema-integrated", 1, {
      upgrade(db) {
        db.createObjectStore("profiles", { keyPath: "id" });
      },
    });
    return {
      read: (id) => db.get("profiles", id),
      async write(row) {
        const tx = db.transaction("profiles", "readwrite");
        const old = await tx.store.get(row.id);
        ensure((old?.seq ?? 0) === row.seq - 1);
        await tx.store.put(row);
        await tx.done;
      },
    };
  }
  const manager = new SQLiteConnection(CapacitorSQLite);
  const db = await manager.createConnection(
    "ema_integrated",
    false,
    "no-encryption",
    1,
    false,
  );
  await db.open();
  await db.execute(
    "CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, body TEXT NOT NULL)",
  );
  return {
    async read(id) {
      const row = (await db.query("SELECT body FROM profiles WHERE id=?", [id]))
        .values?.[0];
      return row && JSON.parse(row.body);
    },
    async write(row) {
      const result =
        row.seq === 1
          ? await db.run("INSERT INTO profiles VALUES(?,?,?)", [
              row.id,
              row.seq,
              JSON.stringify(row),
            ])
          : await db.run(
              "UPDATE profiles SET seq=?,body=? WHERE id=? AND seq=?",
              [row.seq, JSON.stringify(row), row.id, row.seq - 1],
            );
      ensure(result.changes?.changes === 1);
    },
  };
}
let connection: Promise<Storage> | undefined;
async function derive(password: string, salt: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    utf(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: dec(salt), iterations: 600000, hash: "SHA-256" },
    k,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(
  key: CryptoKey,
  id: string,
  seq: number,
  salt: string,
  value: unknown,
) {
  const iv = random(12);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf(id + ":" + seq) },
    key,
    utf(JSON.stringify(value)),
  );
  return { id, seq, salt, iv: enc(iv), cipher: enc(new Uint8Array(cipher)) };
}
async function unseal(key: CryptoKey, row: Row) {
  const plain = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: dec(row.iv),
      additionalData: utf(row.id + ":" + row.seq),
    },
    key,
    dec(row.cipher),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
export async function vault(
  alias: string,
  password: string,
  create?: () => Promise<Session>,
  storage?: Storage,
) {
  ensure(alias.trim() && password.length >= 12);
  const db = storage ?? (await (connection ??= connect()));
  const id = await hash(alias.trim().normalize("NFC"));
  const row = await db.read(id);
  ensure(row ? !create && row.id === id : create);
  const salt = row?.salt ?? enc(random(16));
  if (Capacitor.isNativePlatform()) {
    const name = "ema." + salt;
    if (!row)
      await SecureStorage.set(
        name,
        enc(random(32)),
        false,
        false,
        KeychainAccess.whenUnlockedThisDeviceOnly,
      );
    const secret = await SecureStorage.get(name, false, false);
    ensure(typeof secret === "string");
    password += secret;
  }
  const key = await derive(password, salt);
  let seq = row?.seq ?? 0;
  let state: State = row
    ? await unseal(key, row)
    : {
        schema: 2,
        books: {},
        session: await create!(),
        history: [],
        cursor: "",
        courses: {},
        chunks: {},
        positions: {},
        attempts: 0,
        retry: 0,
      };
  const migrate = Number(state.schema) === 1;
  ensure(migrate || state.schema === 2);
  let tail = Promise.resolve();
  function edit(fn: (draft: State) => void) {
    const job = tail.then(async () => {
      const draft = structuredClone(state);
      fn(draft);
      await db.write(await seal(key, id, seq + 1, salt, draft));
      seq++;
      state = draft;
    });
    tail = job.catch(() => {});
    return job;
  }
  if (!row || migrate)
    await edit((d) => {
      d.schema = 2;
      d.books = {};
    });
  return {
    get state() {
      return state;
    },
    edit,
    async backup(pass: string) {
      ensure(pass.length >= 12);
      const salt = enc(random(16));
      return JSON.stringify(
        await seal(await derive(pass, salt), "ema-history", 1, salt, {
          learner: state.session.learnerId,
          events: state.history.map((h) => h.event),
        }),
      );
    },
    async restore(pass: string, file: string) {
      const row = JSON.parse(file);
      ensure(row.id === "ema-history" && row.seq === 1);
      const payload = await unseal(await derive(pass, row.salt), row);
      ensure(payload.learner === state.session.learnerId);
      await edit((d) => {
        for (const event of payload.events as EventData[]) {
          const old = d.history.find((h) => h.event.id === event.id);
          if (old) {
            ensure(JSON.stringify(old.event) === JSON.stringify(event));
            continue;
          }
          const form = d.courses[event.course]
            ?.find((r) => r.data.revision === event.revision)
            ?.data.units.find((u) => u.id === event.unit)
            ?.forms.find((f) => f.id === event.form);
          ensure(
            form &&
              form.choices.includes(event.choice) &&
              event.version === (form.version ?? 1),
          );
          d.history.push({
            event,
            status: "pending",
            score: Number(form.correct === event.choice),
          });
        }
      });
    },
  };
}
export type Vault = Awaited<ReturnType<typeof vault>>;

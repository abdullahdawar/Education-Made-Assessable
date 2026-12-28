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
  units: (Omit<Unit, "forms" | "target" | "challenge"> & {
    target?: number;
    challenge?: string;
    rounds?: import("./rounds.ts").Round[];
    checks?: Partial<Record<Locale, string>>[];
    models?: { columns: number; cells: number; filled: number[] }[];
    tasks?: import("./Quantity.tsx").Task[];
    numberNames?: Partial<Record<Locale, string[]>>;
    alt?: Partial<Record<Locale, string>>;
    documents?: Partial<Record<Locale, { notes: string; homework: string }>>;
    forms: (Unit["forms"][number] & {
      version?: number;
      task?: number;
      round?: string;
    })[];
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
  expires?: number;
  data: Course;
  digest: string;
  files: Record<string, string>;
};
export type State = {
  schema: 2;
  localOnly?: true;
  pendingPages?: { id: string; target: string };
  writtenFloor?: Record<string, number>;
  recordedVoice?: Partial<Record<Locale, string>>;
  transfer?: { slot: string; secret: string };
  removed?: Record<string, { revision: number; digest: string }>;
  language?: Locale;
  readingPlace?: { course: string; unit: string; page: string };
  bookmarks?: Record<string, string>;
  reviews?: {
    id: string;
    course: string;
    revision: number;
    unit: string;
    check: number;
    language: Locale;
    response: string;
    status: "pending-review";
  }[];
  activities?: Record<string, number[]>;
  rotating?: boolean;
  books: Record<
    string,
    {
      expires?: number;
      localRounds?: Record<string, number[]>;
      extra?: import("./sidecar.ts").Extra;
      practicePin?: string;
      media?: import("./practiceMedia.ts").Media;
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
  paused?: boolean;
  positions: Record<string, number>;
};
export const utf = (s: string) => new TextEncoder().encode(s);
const alphabet = utf(
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
);
export function enc(bytes: Uint8Array) {
  // Encode directly into ASCII. Avoid expanding large encrypted rows into
  // intermediate number arrays and several full-size replacement strings.
  const output = new Uint8Array(Math.ceil((bytes.length * 4) / 3));
  let j = 0;
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i],
      b = bytes[i + 1] ?? 0,
      c = bytes[i + 2] ?? 0;
    output[j++] = alphabet[a >>> 2];
    output[j++] = alphabet[((a & 3) << 4) | (b >>> 4)];
    if (i + 1 < bytes.length)
      output[j++] = alphabet[((b & 15) << 2) | (c >>> 6)];
    if (i + 2 < bytes.length) output[j++] = alphabet[c & 63];
  }
  return new TextDecoder().decode(output);
}
export function dec(s: string) {
  const raw = atob(s.replaceAll("-", "+").replaceAll("_", "/"));
  const b = new Uint8Array(raw.length);
  for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i);
  return b;
}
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
  write: (row: Row, library?: Row) => Promise<void>;
  split?: boolean;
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
      split: true,
      async write(row, library) {
        const tx = db.transaction("profiles", "readwrite");
        const old = await tx.store.get(row.id);
        ensure((old?.seq ?? 0) === row.seq - 1);
        if (library) await tx.store.put(library);
        await tx.store.put(row);
        await tx.done;
      },
    };
  }
  return openNativeStorage(CapacitorSQLite).catch((error) => {
    // A failed native open must not poison every later profile attempt.
    connection = undefined;
    throw error;
  });
}

export async function openNativeStorage(
  bridge: typeof CapacitorSQLite,
): Promise<Storage> {
  const manager = new SQLiteConnection(bridge);
  // Lock reloads JS while the native plugin can retain the old handle.
  // This single-WebView app owns the plugin. Reconcile once per JS lifetime
  // before opening the sole database. An empty registry normally returns false.
  await manager.checkConnectionsConsistency();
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
  create?: "practice" | (() => Promise<Session>),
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
        ...(create === "practice"
          ? {
              localOnly: true as const,
              session: {
                learnerId: "",
                accessToken: "",
                refreshToken: "",
                deviceId: "",
                key: "",
              },
            }
          : { session: await create!() }),
        history: [],
        cursor: "",
        courses: {},
        chunks: {},
        positions: {},
        attempts: 0,
        retry: 0,
      };
  // A profile and its library move together in one IndexedDB transaction.
  // An interleaved reopen fails closed on sequence mismatch.
  const root = state as State & { librarySeq?: number };
  let librarySeq = root.librarySeq;
  const libraryId = id + ".library";
  if (librarySeq !== undefined) {
    const library = await db.read(libraryId);
    ensure(library && library.id === libraryId && library.seq === librarySeq);
    const data = await unseal(key, library);
    state.books = data.books;
    state.courses = data.courses;
    delete root.librarySeq;
  }
  function same(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (
      !a ||
      !b ||
      typeof a !== "object" ||
      typeof b !== "object" ||
      Array.isArray(a) !== Array.isArray(b)
    )
      return false;
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (k) =>
          Object.hasOwn(b, k) && same(Reflect.get(a, k), Reflect.get(b, k)),
      )
    );
  }
  const migrate = Number(state.schema) === 1;
  ensure(migrate || state.schema === 2);
  let tail = Promise.resolve();
  function edit(fn: (draft: State) => void) {
    const job = tail.then(async () => {
      const draft = structuredClone(state);
      fn(draft);
      if (
        db.split &&
        (librarySeq !== undefined ||
          Object.keys(draft.books).length ||
          Object.keys(draft.courses).length)
      ) {
        const { books, courses, ...mutable } = draft;
        const changed =
          librarySeq === undefined ||
          !same(books, state.books) ||
          !same(courses, state.courses);
        const version = changed ? seq + 1 : librarySeq!;
        const library = changed
          ? await seal(key, libraryId, version, salt, { books, courses })
          : undefined;
        await db.write(
          await seal(key, id, seq + 1, salt, {
            ...mutable,
            librarySeq: version,
          }),
          library,
        );
        librarySeq = version;
      } else await db.write(await seal(key, id, seq + 1, salt, draft));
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
  // Claim the encrypted journal with a sequence-checked write before cleanup.
  // An old opener cannot erase rows another writer just activated.
  if (state.pendingPages) {
    const pending = state.pendingPages;
    ensure(
      state.localOnly &&
        !Object.values(state.books).some((b) => b.extra?.id === pending.id),
    );
    await edit(() => {});
    await (await import("./sidecar.ts")).discardExtra(pending);
    await edit((d) => {
      delete d.pendingPages;
    });
  }
  return {
    get state() {
      return state;
    },
    edit,
    async backup(pass: string) {
      ensure(!state.localOnly);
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
      ensure(!state.localOnly);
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

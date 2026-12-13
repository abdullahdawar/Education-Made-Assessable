import { openDB } from "idb";
export interface Store {
  add: (id: string, body: string) => Promise<void>;
  all: () => Promise<string[]>;
}
export async function browserStore(): Promise<Store> {
  const db = await openDB("ema_v3_pilot", 1, {
    upgrade(db) {
      db.createObjectStore("records", { autoIncrement: true }).createIndex(
        "id",
        "id",
        { unique: true },
      );
    },
  });
  return {
    async add(id, body) {
      await db.add("records", { id, body });
    },
    all: async () => (await db.getAll("records")).map((row) => row.body),
  };
}
export interface SQL {
  execute: (sql: string) => Promise<unknown>;
  run: (sql: string, params: string[]) => Promise<unknown>;
  query: (sql: string) => Promise<{ values?: any[] }>;
}
export async function sqlStore(db: SQL): Promise<Store> {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, body TEXT NOT NULL)",
  );
  return {
    async add(id, body) {
      await db.run("INSERT INTO records(id,body) VALUES (?,?)", [id, body]);
    },
    async all() {
      return (
        (await db.query("SELECT body FROM records ORDER BY rowid")).values?.map(
          (row) => row.body,
        ) ?? []
      );
    },
  };
}

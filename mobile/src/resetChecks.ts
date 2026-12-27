import { ensure } from "./vault.ts";

// Only local profile metadata, never ciphertext, aliases, passwords or key values.
export function profileKeys(rows: { salt: unknown }[], names: string[]) {
  ensure(rows.length > 0);
  const targets = new Set<string>();
  for (const { salt } of rows) {
    ensure(typeof salt === "string" && /^[A-Za-z0-9_-]{21}[AQgw]$/.test(salt));
    targets.add("ema." + salt);
  }
  ensure(targets.size === rows.length && names.includes("ema.founder.ios.v1"));
  const remove = [...targets].sort();
  ensure(remove.every((k) => names.includes(k)));
  return { remove, keep: names.filter((k) => !targets.has(k)).sort() };
}

export function checkTargetBundle(
  expected: unknown,
  actual: unknown,
  launch: unknown,
) {
  ensure(
    typeof expected === "string" &&
      /^org\.ema\.founder\.[a-z0-9]+$/.test(expected) &&
      expected === actual,
  );
  ensure(typeof launch === "string" && /^[0-9A-F-]{36}$/.test(launch));
}

import {
  deadline,
  retryAfter,
  remember,
  waitForSlot,
  type Waiting,
  limit,
  Busy,
} from "./retry.ts";
import { Capacitor } from "@capacitor/core";
import {
  dec,
  enc,
  ensure,
  hash,
  random,
  utf,
  type Session,
  type Vault,
} from "./vault.ts";
export class HTTPError extends Error {
  status: number;
  retryAfter: number;
  requestId: string;
  constructor(status: number, headers?: Headers) {
    super("HTTP " + status);
    this.status = status;
    this.retryAfter = retryAfter(headers);
    this.requestId = headers?.get("X-Request-ID") ?? "";
  }
}
async function sign(key: string, msg: string) {
  const priv = await crypto.subtle.importKey(
    "pkcs8",
    dec(key),
    "Ed25519",
    false,
    ["sign"],
  );
  return enc(
    new Uint8Array(await crypto.subtle.sign("Ed25519", priv, utf(msg))),
  );
}
async function request(
  path: string,
  value?: unknown,
  s?: Session,
  active = false,
  headers: Record<string, string> = {},
) {
  const target = "/api/v3/" + path,
    method = value === undefined ? "GET" : "POST";
  const body = value === undefined ? undefined : JSON.stringify(value);
  const h = new Headers(headers);
  if (body) h.set("Content-Type", "application/json");
  if (s) {
    h.set("Authorization", "Bearer " + s.accessToken);
    if (active) {
      const nonce = enc(random(32));
      h.set("X-Nonce", nonce);
      h.set(
        "X-Proof",
        await sign(
          s.key,
          [
            "ema-v3",
            method,
            target,
            await hash(s.accessToken),
            nonce,
            await hash(body ?? ""),
          ].join("\n"),
        ),
      );
    }
  }
  const origin = import.meta.env?.VITE_EMA_ORIGIN ?? "";
  ensure(
    origin
      ? new URL(origin).origin === origin && origin.startsWith("https://")
      : !Capacitor.isNativePlatform() && location.protocol === "https:",
  );
  const res = await fetch(origin + target, {
    method,
    body,
    headers: h,
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new HTTPError(res.status, res.headers);
  return res;
}
// AUTH-01. Ordinary requests never carry recovery proof. Only a transport
// failure followed by a denied retry permits a one-shot recovery attempt.
class AdmissionThrottle extends HTTPError {}
async function exchange(
  key: string,
  credential: string,
  devicePublicKey?: string,
  interrupted = false,
  attempt = 0,
): Promise<Session> {
  const path = devicePublicKey ? "sessions" : "sessions/refresh";
  const identity = devicePublicKey
    ? { enrollmentCode: credential, devicePublicKey }
    : { refreshToken: credential };
  const digest = await hash(credential);
  const normal = devicePublicKey
    ? identity
    : { ...identity, proof: await sign(key, "refresh\n" + digest) };
  async function send(body: object) {
    const res = await request(path, body);
    const data = await res.json();
    ensure(data.learnerId && data.accessToken && data.refreshToken);
    return data;
  }
  if (!interrupted) {
    try {
      return await send(normal);
    } catch (e) {
      if (devicePublicKey && e instanceof HTTPError && e.status === 429) {
        remember(deadline(e.retryAfter, attempt));
        throw new AdmissionThrottle(429);
      }
      if (e instanceof HTTPError) throw e;
    }
  }
  try {
    return await send(normal);
  } catch (e) {
    if (devicePublicKey && e instanceof HTTPError && e.status === 429) {
      remember(deadline(e.retryAfter, attempt));
      throw new Busy();
    }
    if (!(e instanceof HTTPError) || e.status !== 401) throw e;
  }
  const purpose = devicePublicKey ? "enroll" : "refresh";
  const recoveryProof = await sign(
    key,
    ["ema-v3-recover", purpose, digest].join("\n"),
  );
  try {
    return await send({ ...identity, recoveryProof });
  } catch (e) {
    if (devicePublicKey && e instanceof HTTPError && e.status === 429) {
      remember(deadline(e.retryAfter, attempt));
      throw new Busy();
    }
    throw e;
  }
}
export async function enroll(
  enrollmentCode: string,
  signal = new AbortController().signal,
  report: Waiting = () => {},
): Promise<Session> {
  const pair = (await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const publicKey = enc(
    new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
  );
  const key = enc(
    new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey)),
  );
  // Keep one key across pre-admission throttles. Never loop over recovery,
  // device registration or a signed verification request.
  let s: Session;
  for (let attempt = 0; ; attempt++) {
    await waitForSlot(signal, report, attempt);
    try {
      s = await exchange(key, enrollmentCode, publicKey, false, attempt);
      break;
    } catch (e) {
      if (!(e instanceof AdmissionThrottle)) throw e;
      if (attempt >= limit) throw new Busy();
    }
  }
  const { deviceId, challenge } = await (
    await request(
      "devices",
      { publicKey, platform: Capacitor.getPlatform() },
      s,
    )
  ).json();
  await request(
    "devices/verify",
    {
      deviceId,
      signature: await sign(key, "verify\n" + deviceId + "\n" + challenge),
    },
    s,
  );
  return { ...s, deviceId, key };
}
export function client(v: Vault) {
  ensure(!v.state.localOnly);
  let refreshing: Promise<void> | undefined;
  async function refresh() {
    const { refreshToken, key, learnerId } = v.state.session;
    const interrupted = v.state.rotating === true;
    // Persist intent before sending. CAS prevents stale tabs from rotating.
    await v.edit((d) => {
      ensure(d.session.refreshToken === refreshToken);
      d.rotating = true;
    });
    const next = await exchange(key, refreshToken, undefined, interrupted);
    ensure(
      next.learnerId === learnerId && next.accessToken && next.refreshToken,
    );
    await v.edit((d) => {
      ensure(d.session.refreshToken === refreshToken);
      delete d.rotating;
      d.session.accessToken = next.accessToken;
      d.session.refreshToken = next.refreshToken;
    });
  }
  async function api(
    path: string,
    value?: unknown,
    headers?: Record<string, string>,
  ) {
    const session = v.state.session;
    ensure(session.accessToken);
    try {
      return await request(path, value, session, true, headers);
    } catch (e) {
      if (!(e instanceof HTTPError) || e.status !== 401) throw e;
      if (session.accessToken === v.state.session.accessToken)
        await (refreshing ??= refresh().finally(() => {
          refreshing = undefined;
        }));
      return request(path, value, v.state.session, true, headers);
    }
  }
  return {
    api,
    async revoke() {
      await api("devices/revoke", { deviceId: v.state.session.deviceId });
      await v.edit(({ session: s }) => {
        s.accessToken = s.refreshToken = s.key = "";
      });
    },
    async recover(invite: string, signal?: AbortSignal, report?: Waiting) {
      const s = await enroll(invite, signal, report);
      await v.edit((d) => {
        ensure(d.session.learnerId === s.learnerId);
        delete d.rotating;
        d.session = s;
      });
    },
  };
}
export type API = ReturnType<typeof client>["api"];

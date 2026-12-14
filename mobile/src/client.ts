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
  constructor(status: number) {
    super("HTTP " + status);
    this.status = status;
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
  if (!res.ok) throw new HTTPError(res.status);
  return res;
}
export async function enroll(enrollmentCode: string): Promise<Session> {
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
  const s: Session = await (
    await request("sessions", { enrollmentCode, devicePublicKey: publicKey })
  ).json();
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
  let refreshing: Promise<void> | undefined;
  async function refresh() {
    const { refreshToken, key, learnerId } = v.state.session;
    const proof = await sign(key, "refresh\n" + (await hash(refreshToken)));
    const next = await (
      await request("sessions/refresh", { refreshToken, proof })
    ).json();
    ensure(
      next.learnerId === learnerId && next.accessToken && next.refreshToken,
    );
    await v.edit((d) => {
      ensure(d.session.refreshToken === refreshToken);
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
    async recover(invite: string) {
      const s = await enroll(invite);
      await v.edit((d) => {
        ensure(d.session.learnerId === s.learnerId);
        d.session = s;
      });
    },
  };
}
export type API = ReturnType<typeof client>["api"];

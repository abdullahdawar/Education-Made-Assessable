import { Capacitor } from "@capacitor/core";
import {
  SecureStorage,
  KeychainAccess,
} from "@aparajita/capacitor-secure-storage";
import { ensure, hash, enc, random } from "./vault.ts";
import {
  batch,
  loadIndex,
  checkTarget,
  device,
  until,
  privatePolicy,
} from "./founder.ts";

// Bootstrap displays only a commitment. Never create a replacement on import.
export async function authorizeDevice(bootstrap: boolean) {
  ensure(
    Capacitor.getPlatform() === "ios" &&
      !import.meta.env.VITE_EMA_ORIGIN &&
      !import.meta.env.VITE_EMA_PRACTICE_ORIGIN &&
      !import.meta.env.VITE_EMA_PIN &&
      !import.meta.env.VITE_EMA_PRACTICE_PIN &&
      !import.meta.env.VITE_EMA_PRACTICE_MANIFESTS,
  );
  const name = "ema.founder.ios.v1";
  let key = await SecureStorage.get(name, false, false);
  if (bootstrap && key === null) {
    await SecureStorage.set(
      name,
      enc(random(32)),
      false,
      false,
      KeychainAccess.whenUnlockedThisDeviceOnly,
    );
    key = await SecureStorage.get(name, false, false);
  }
  ensure(typeof key === "string" && /^[A-Za-z0-9_-]{43}$/.test(key));
  const commitment = await hash("ema-founder-ios-v1/" + key);
  if (!bootstrap) {
    checkTarget(device, commitment, until);
    if (batch) await loadIndex();
    ensure(
      privatePolicy &&
        /^[a-f0-9]{64}$/.test(privatePolicy.manifests[0]) &&
        /^[A-Za-z0-9_-]{43}$/.test(privatePolicy.pin),
    );
  }
  return commitment;
}

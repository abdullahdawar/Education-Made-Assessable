# Mobile integration · 15 December

React uses Portal for profile enrollment, lock, recovery, grade and subject selection, sync and history. Practice renders signed counter and sequence activities. Reader renders localized lesson sections and bounded visual programs. Narrator plays verified recordings or local voices. A service worker precaches the production web shell. IndexedDB and native SQLite share the encrypted vault contract. No classroom service is required for an installed lesson.

The client uses the HTTPS origin of the browser by default. For a real native build supply VITE_EMA_ORIGIN as the exact HTTPS service origin and VITE_EMA_PIN as the base64url Ed25519 verification key for key ID pilot. A plain build has no release trust configured. Fail closed on missing pins. The test harness generates a disposable pin and service. Never promote its dist output. No private keys belong in Vite variables.

From mobile use npm ci, npm test, npm run build and npx cap sync. The integration Vite dev server uses loopback 5393. Keep the original worktree preview on 5293. The TLS test harness binds 8493 only for its run. The isolated backend suite uses 8393. See native-device-verification.md.

The legacy ?demo path retains the original anonymous two-unit regression fixture. Never use it for identifiable work. Its separate store is not automatically attributed to authenticated learners.

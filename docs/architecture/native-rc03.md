# RC03 · native storage preflight

**Device acceptance blocked.** The [manifest](native-rc03.json) pins a private QA payload, not an installer. RC02 remains immutable. Its [browser acceptance](native-rc02-middle.md) is historical evidence. No new curriculum, browser persistence, server, dependency or credit changes.

## Reproduced failure and narrow fix

Portal Lock calls location.reload(). A new JS realm loses its SQLiteConnection registry. On iOS the pinned CapacitorBridge.reset clears calls and listeners, while the plugin can retain its database dictionary. Both CapacitorSQLite.swift and CapacitorSQLite.java reject a duplicate read/write connection. RC02 created ema_integrated unconditionally and retained even a rejected startup promise.

The new native open calls checkConnectionsConsistency before creation. For an empty JS registry SQLite 8.1.1 closes stale handles and returns false on both platforms. This relies on the production app being the sole owner in one WebView. Revisit before adding another connection owner. Native open errors clear the cached promise for a later explicit retry. No database deletion or key replacement.

The failing control used the RC02 adapter extracted behind an injectable bridge. It reproduced “Connection ema_integrated already exists”. The new tests run the actual npm SQLite wrapper and Node in-memory SQLite with a simulated retained bridge. They check encrypted row continuity through successive opens, pending ID, retry timestamp, language, stale-write rejection, failure isolation, in-flight sharing and recovery. They do not execute Swift, Java or OS secure storage.

## New platform evidence

| Area | Observed configuration and gate |
|---|---|
| WebCrypto | client.ts generates Ed25519, exports raw public and PKCS#8 private keys and reimports for signing. packages.ts imports the raw verification key. No fallback. iOS deployment 15 and Android API 24 with Capacitor's default WebView 60 are installation settings only. Screen for [WebKit 17](https://webkit.org/blog/14445/webkit-features-in-safari-17-0/) and [Chromium 137](https://developer.chrome.com/release-notes/137) or newer per [WebView compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/SubtleCrypto.json). Require actual secure context, key round trip, signed request and verified download in each embedded browser. Older engines cannot be assumed usable. |
| Origin and trust | Capacitor 8.7.1 defaults to capacitor://localhost on iOS and https://localhost on Android. No server override or native service worker. backend/internal/v3/guard.go accepts these exact configured origins, requires TLS and supports proof headers and Retry-After. Confirm actual Origin and OPTIONS on device. Never allow null or wildcard. No ATS exception, Android cleartext disabled. The public package pin authenticates manifests independently of HTTPS. RC03 reuses RC02 final1's retired QA public pin and loopback solely for reproducibility. |
| Storage | SQLite uses no database-wide encryption. The row envelope exposes hashed alias, sequence, salt and IV. Profile contents use AES-GCM with PBKDF2-SHA256 at 600,000 iterations and a device secret. Secure storage 8.0.1 requests nonsynchronizing whenUnlockedThisDeviceOnly on iOS and uses AndroidKeyStore with AES-GCM on Android. Browser split-library storage does not exercise native whole-row writes. Test the largest intended profile for bridge limits, interruption and low space. |
| Backup and permissions | SQLite's default iOS Documents path bypasses the custom-directory backup exclusion in UtilsFile.swift. Assume ciphertext can be backed up without a portable key. Android allowBackup is false but [device transfers can vary](https://developer.android.com/identity/data/autobackup). Verify restore fails closed and decide backup policy before real use. No migration performed. Android app declares INTERNET, launcher and a nonexported grant-capable FileProvider with broad external/cache paths. Inspected plugin manifests add no permissions. Inspect final merged manifest, grants, privacy disclosures and entitlements. No microphone permission needed for speech output. |
| Build and signing | Both generated registries list SecureStorage and CapacitorSQLitePlugin. Synced Swift package and Android app Capacitor Gradle file matched tracked inputs. SwiftPM has exact Capacitor but ranged KeychainSwift, SQLCipher and ZIPFoundation dependencies without tracked Package.resolved. Gradle 8.14.3 wrapper lacks a distribution checksum and resolved dependency locks. No Android release signing configuration in app build.gradle. Xcode automatic signing requires an authorized team. Archive resolved dependencies, tool versions, signing identity metadata and installer SHA-256 before claiming an installer is reproducible. |

## Checks completed

From mobile, node --experimental-strip-types --test tests/native-storage.mjs passed 3/3 after the failing control. npm test passed 26/26 in a fresh staged archive. node_modules/.bin/oxlint src tests integration passed in the tracked worktree. The ignored archive was skipped by lint. plutil -lint ios/App/App/Info.plist ios/App/App.xcodeproj/project.pbxproj passed. npm ci --offline --no-audit --no-fund reproduced the inspected native plugin sources. npm run build matched the clean rebuild. node_modules/.bin/cap sync ios and android copied all nine files identically. node_modules/.bin/playwright test tests/offline.spec.js --workers=1 passed 2/2. Source inventory pins and Go binary digest matched RC02. Logs are under ignored output/local/rc-native-03. The initial preflight did not execute native code. See the subsequent signed browser check below.

## First authorized run

Follow the [existing setup handoff](native-rc02.md) for Xcode 26.6 on this Intel Mac and device pairing. Full Xcode, Android platform/build tools and authorized device access remain unconfirmed or missing. Real operator identity and invitation issuance remain blocked. Use a disposable test identity only.

In a fresh checkout of the manifest commit, from mobile, after approval and prerequisites, supply a reachable private HTTPS origin and corresponding trusted public verification pin. Do not use the QA loopback or change trust settings. These new values require a new payload digest.

```sh
set -eu
export VITE_EMA_ORIGIN="${VITE_EMA_ORIGIN:?approved HTTPS origin}"
export VITE_EMA_PIN="${VITE_EMA_PIN:?matching public pin}"
npm ci --offline --no-audit --no-fund
npm run build
node_modules/.bin/cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -showdestinations
open ios/App/App.xcodeproj
```

Select the authorized team and paired phone in Xcode, then Run. Android secondary path after local SDK and JDK setup, from the same mobile directory:

```sh
node_modules/.bin/cap sync android
(cd android && ./gradlew :app:assembleDebug)
shasum -a 256 android/app/build/outputs/apk/debug/app-debug.apk
```

| Order | Required observation on each authorized platform |
|---|---|
| 1 | Record OS and actual WebView version. Confirm secure context, crypto operations, plugin registration and exact CORS/TLS before using a synthetic invitation. First enrollment and signed download require connectivity. Reject wrong pin and altered package. |
| 2 | Save an eligible lesson. Lock and reopen twice without killing the app. Verify correct profile and bookmark, wrong passphrase denial and no cross-profile access. This directly targets the fixed lifecycle. |
| 3 | Enable airplane mode and explicitly disable Wi-Fi. Force-close, reopen with invitation blank, repeat after reboot and OS unlock. Verify local reading and practice, saved state and interrupted-write recovery. |
| 4 | Check English, Pashto and Urdu bodies and direction. Record actual local voice availability, playback and unavailable behavior offline. No guaranteed Pashto voice or recorded playback. |
| 5 | Reconnect, exercise cancellation, 429 delay, fresh proof, duplicate-safe synthetic recovery and signed update with bookmark retention. Keep official forms and credit absent. Verify backup/transfer isolation using disposable profiles only. |

## Follow-up · 26 December 2026

Verified commit 67d476b67372adc6c9bcc91b092ac33771a846d5, both tree IDs, pinned input and safe export hashes and all nine archived QA payload files. Separate ephemeral public pins were built for each synthetic browser run. The archived QA payload was left intact.

| Browser run | Units | Lessons | Local rounds | Signed updates | TestPilot |
|---|---:|---:|---:|---:|---:|
| Grade 1 | 63 | 166 | 221 | 6 | 71.38 s |
| Grade 6 | 58 | 124 | 350 | 7 | 40.36 s |

Both production Chrome runs entered Portal, enrolled online, installed signed courses, read offline, locked, closed and reopened the disposable profile offline, retained last-unit selections, reconnected and verified revision 4. Grade 1 also restored the saved section after restart and update. Reduced motion, feedback and targeted axe checks passed. The isolated backend asserted zero official events, practice definitions and credit. These runs used IndexedDB and did not execute the native SQLite fix.

Ran nice -n 10 bash backend/integration/verify.sh sequentially with EMA_UX=polish, VITE_EMA_ORIGIN=https://127.0.0.1:8493, RAYON_NUM_THREADS=1, UV_THREADPOOL_SIZE=2 and GOMAXPROCS=2. Grade 1 used EMA_H1_HANDOFF. Grade 6 used EMA_G6_ASSETS and EMA_G6_REVIEW only for fixture selection. See [private input paths](native-rc01.md). Logs and individual file checksums remain under output/local/rc-native-03/signed-smoke.

Xcode 26.5 (17F42) appeared during the session with iPhoneOS26.5.sdk and iPhoneSimulator26.5.sdk. This supersedes the earlier installation status. The first Grade 6 attempt stopped before browser launch when Git reported the new Xcode license was pending. The browser rerun used the previously installed standalone Command Line Tools via process-local DEVELOPER_DIR=/Library/Developer/CommandLineTools. With DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer, xcodebuild -version succeeded but xcodebuild -checkFirstLaunchStatus returned 69. No license acceptance, runtime installation, simulator run, signing or native build. Owner must open Xcode, review the license and finish first launch. Recheck status and available runtimes before choosing a build destination.

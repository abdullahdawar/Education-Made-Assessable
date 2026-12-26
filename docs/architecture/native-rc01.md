# EMA V3 native RC01 · private verification

**Native launch remains blocked.** Use the commit introducing [the manifest](native-rc01.json) and its exact mobile and backend trees. The manifest pins A's inventory, B's app base plus the production guard, C's matching implementation and separate capacity evidence. No branch merge. Compared Go modules, V3 migration, server and API code with C. Differences in the relevant paths were tests and verification tooling.

The production build previously allowed a demo query to bypass the profile gate and included the legacy Counting fixture. RC01 gates that path on development mode. Exclude development servers and all earlier payloads. Only final1 is the frozen Capacitor payload. The independent final6 browser build uses another ephemeral public key. Both clean rebuilds matched their tested bytes. Loopback and discarded QA signing keys preclude further enrollment with these bytes. Changing origin or pin requires a fresh build and digest.

## Scope and results

A inventory reconciled to 39 courses, 379 units and 941 lessons, including all 72 Grade 4 units. Grade 1 matched 166 lesson identifiers and the safe source map. Grades 2–6 matched staged curriculum trees. Grades 2–5 retain historical learner evidence only. Twelve disputed Pashto bodies and 19 missing Urdu bodies remain out. No media, religious review, rights, language or assessment holds lifted.

Chrome entered mobile/src/main.tsx through Portal, Library and Reader with disposable profiles. Both runs passed enrollment, proof-authenticated download, signed admission, offline restart, bookmark persistence, reconnect with empty outbox and signed revision 3 to 4. No official definitions, events or credit. Keyboard feedback, reduced motion and targeted axe WCAG A/AA checks at 390 and 1280 passed. Local screenshots include 768. Browser persistence used encrypted IndexedDB.

| Signed run | Units | Distinct local rounds | Updates | TestPilot |
|---|---:|---:|---:|---:|
| Grade 1 | 63 | 221 | 6 | 73.80 s |
| Grade 6 | 58 | 350 | 7 | 47.51 s |

Grade 1 exercised 328 bodies and 442 English/Pashto practice runs. H1 export checks passed 2/2, mobile unit tests 20/20, production Playwright 2/2 including cold offline demo denial. Lint passed. Separate socket-only disposable ema_v3_backend_test checks passed Counting hold, nonempty synthetic signed sync, tamper rejection, duplicate handling, restart recovery, offline restore, race and vet. Opt-in load excluded. No held learner attempt exercised.

## Reproduction

From the integration worktree with the existing private safe exports, cached dependencies and manifest toolchain, run the following. The signed harness generates new QA keys per run. Original logs are under ignored output/local/rc-native-01/{final6,final1,backend,unit,preview}.log.

```sh
set -eu
export VITE_EMA_ORIGIN=https://127.0.0.1:8493 EMA_UX=polish
A="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local && pwd)"
export EMA_G6_ASSETS="$A/unified-classroom" EMA_G6_REVIEW="$A/grade6-acceptance"
bash backend/integration/verify.sh
unset EMA_G6_ASSETS EMA_G6_REVIEW
export EMA_H1_HANDOFF="$A/grade1-stream-b"
bash backend/integration/verify.sh
python3 -B mobile/tools/test_h1_export.py -v
sh backend/internal/v3/verify.sh
(cd mobile && node_modules/.bin/oxlint src tests integration)
RC="$(mktemp -d)"
(cd backend && go build -mod=readonly -trimpath -buildvcs=false -o "$RC/ema-v3" ./cmd/v3)
git archive HEAD mobile | tar -x -C "$RC"
export VITE_EMA_PIN="$(node -p "require('./docs/architecture/native-rc01.json').builds.final1.VITE_EMA_PIN")"
cd "$RC/mobile"
npm ci --offline --no-audit --no-fund
npm run build
node_modules/.bin/cap sync android
node_modules/.bin/cap sync ios
npm test
node_modules/.bin/playwright test tests/offline.spec.js --workers=1
```

For final6 substitute its pin before building. Hash the concatenated sorted dist file records with SHA-256. Each UTF-8 record is lowercase SHA-256 hex, two spaces, relative path and LF. All nine final1 files matched both synced public directories byte for byte. Use fresh staging to avoid old local assets.

## Native acceptance next

Capacitor 8.7.1, org.ema.offline.pilot 1.0 (1), secure storage 8.0.1 and SQLite 8.1.1 synced. Native dependencies remain unresolved. No APK, simulator build or verified authorized target.

1. Android min 24, compile/target 36, AGP 8.13.0. Local Temurin 21 and command-line tools 19 exist. sdkmanager --list_installed returned no SDK packages. Platform 36, build tools 36.0.0 and platform tools await license acceptance and installation. Gradle wrapper present, 8.14.3 distribution uncached. No adb or emulator. iOS 15 project uses Swift tools 5.9. xcode-select points to CommandLineTools. xcodebuild and simulator SDK probes failed. Full Xcode and simulator runtime required.
2. Use an authorized isolated target and reachable private trusted HTTPS issuer, allowlisted WebView origins and matching signing pin. Build and hash native artifact. Test enrollment, H1 denial, signed download, offline process kill and reopen, device secret isolation, SQLite ema_integrated persistence, interrupted sync, duplicate recovery, signed update and rollback protection.
3. Exercise actual client throttling before classroom acceptance. C's separate 300-user run recorded 17,060 successes, 6,600 events, zero unexpected failures and 495 throttles over 650 s. All 225 affected recovered with harness retries, login p95 about 195 s. Sync and changes approached quota. Client inspection found enrollment propagates 429 without automatic retry. Sync stores Retry-After plus jitter but manual or online triggers may re-enter early. Verify on device under shared NAT and address confirmed defects separately.

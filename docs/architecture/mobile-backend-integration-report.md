# EMA V3 integration report · 15 December 2026

**Browser pilot passed. Production release on hold.** Worktree ema-int resumed at remote 0b62c07 on integration/ema-v3. No unstaged work was missing. Its archived e2e.log, unit.log and browser.log confirmed the earlier two-unit run, simulation and anonymous browser regressions. The original node preview remained on 5293. No V2 handlers, classroom databases, curriculum worktrees or narration workers were changed.

## Implementation and observations
- 80ec43a merged the independent backend at 90e8752 after checking common base d1dad53 and the handoff. Mobile baseline ad01536 was already an ancestor. AUTH-01 and HTTP-02 required a new integrated test.
- a27d4a3 added signed recovery, request diagnostics and reviewed WAV handling. The harness now interrupts enrollment and rotation after headers, checks denial of the ordinary retry and exercises one-shot recovery. Both exchanges returned 200, 401 and 200 in order. It also tests streamed file-backed delivery with a dedicated synthetic approval and isolated review directory.
- fb098ff added schema 2, multilingual reading, the Grade 4 bounded interpreter and migration tests. The 39-slot menu is distinct from the 25 conversion candidates. See curriculum-package-integration.md.
- 34b5fa4 extended the authenticated browser run to five courses. TestPilot passed in 35.54 seconds. Chrome passed its final scenario in 19.2 seconds. It used a pinned ephemeral TLS test certificate on 127.0.0.1:8493, an offline cold restart, a second browser profile and a disposable MySQL schema. A 375px-width assertion and automated axe WCAG 2 A/AA checks covered the initial lesson screen only.
- The pilot rejects an interrupted range, resumes installation, reopens offline, verifies two distinct forms, advances the server clock 181 days, retries a lost committed response and confirms exactly three durable events. It rejects a corrupt update, accepts a retry, merges the second device and reopens reading collections without network access. A muted synthetic WAV advanced and restored its position. This does not establish audible narration quality.

## Reproduction and results

Run from the project root with Node 24, Chrome, Go 1.27.5, Python 3 and MySQL 26.7 tools. Use a short registered checkout path for Unix sockets. Fetch the Grade 4 source branch if the pinned object is missing. Keep 5293 available to the original preview.

```sh
(cd mobile && npm ci && npm test && npx oxlint src integration tools tests && npm run build && npx cap sync)
python3 mobile/tools/convert.py 1
(cd mobile && npx tsx tools/check-candidates.mjs)
(cd frontend && npm ci --no-audit && npm test && npm run lint && npm run build)
GOMAXPROCS=2 backend/internal/v3/verify.sh
(cd backend && GOMAXPROCS=2 go vet ./integration)
backend/integration/verify.sh
```

The mobile suite passed 7 tests. Lint, TypeScript, Vite and Capacitor sync passed. The existing frontend passed 30 tests, lint and build. The updated Grade 4 game tests passed 8 tests in an isolated archive. The original anonymous offline suite passed twice across its two cases before restart. It was not repeated. Exact targeted commands:

```sh
mkdir -p output/local/int/grade4
git archive 3fa48fb frontend/src frontend/tests/games.test.mjs frontend/package.json | tar xf - -C output/local/int/grade4
node --test output/local/int/grade4/frontend/tests/games.test.mjs
(cd mobile && npx playwright test tests/offline.spec.js --workers=1)
```

The backend wrapper ran these commands from backend with EMA_TEST_DB=0 and EMA_V2_DISPOSABLE_TEST=0:

```sh
EMA_V3_TEST=0 go test -count=1 ./...
go vet ./...
EMA_V3_TEST=1 go test -count=1 -v ./internal/v3
EMA_V3_TEST=1 go test -race -count=1 ./...
```

All passed. Thirteen backend tests passed in the explicit MySQL run. TestReconnectLoad was opt-in and skipped. Race coverage did not enable the Chrome harness. The final integration wrapper ran EMA_INTEGRATED=1 GOMAXPROCS=2 go test -count=1 -v ./integration separately. No classroom database scenarios were enabled. Both database test processes use only disposable ema_v3_backend_test on distinct socket-only instances. The integration wrapper checks the worktree marker and server data directory before use and resets only its own V3 tables. It builds dist with an ephemeral public pin. It is not a persistent deployment.

## Failures and recovery
- The previous backend script refused a pre-existing output/local/v3 directory. The integrated hardening script uses a fresh isolated directory and passed.
- During the earlier pilot, axe caught an invalid label, a request interception helper rejected the synthetic certificate and a transient UI assertion missed a completed retry. The image role was fixed. Faults are injected server-side, and receipt safety is verified in SQL.
- A pre-header reset in the first hardened run ended at 401 with all three events still pending. The test now uses an explicitly truncated response. Invisible transport retries remain an operational recovery risk.
- The expanded run timed out at 120 seconds. Replacing exact wrapped label lookups with named combobox selectors and bounded action timeouts yielded a passing run.
- No approved Android license, Xcode SDK or physical-device evidence. See native-device-verification.md. No real student credentials, production keys or restricted media were used.

At the last resource check the Intel Mac had 382 GiB free, 16 available CPUs, no thermal warning and no throttled memory pages. Load averages fluctuated around 10–16. Backend concurrency was constrained to two Go processors and Chrome used one worker. Outputs stay under ignored output/local. No public deployment or main merge.

## 21 December reference update

The [functional matrix](offline-functional-coverage-matrix.md), [endurance report](offline-endurance-report.md) and [continuation commands](engineering-continuation-checkpoint.md) supersede the two-unit counts above. The signed practice package now spans all 13 Grade 1 Mathematics units and supports separate, local teacher-review responses. The last signed browser run preserved 27 acknowledged objective events with 26 distinct credits. Release and expansion remain held.

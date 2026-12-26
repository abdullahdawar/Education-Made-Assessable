# RC04 · iOS profile header

Private launch-only candidate, 27 December 2026 PKT. [Frozen inputs](native-rc04.json) reuse the RC03 core, Swift resolution, loopback and retired QA public pin. No live enrollment. The only product changes are viewport-fit=cover and main padding that honors the reported safe area while retaining minimum spacing. No authorization, package, grade or credit changes.

## Verification

The earlier RC03 iPhone 16 portrait screenshot showed the status bar and Dynamic Island covering the header. RC04 on the same isolated iOS 26.5 simulator showed the complete EMA / Offline learning header below both, with the empty profile form visible. An early screenshot still showed white content before rendering. Landscape, other devices and launch performance remain unverified.

| Xcode 26.5 Debug output | Files | SHA-256 of sorted file records |
|---|---:|---|
| Unsigned iPhone arm64 | 39 | c06009944b2410b163873207e1bd97fedf77f6bdf0a01bafd9e7aebe68c98cc0 |
| Unsigned simulator x86_64 | 41 | bc529138be25d8816f8dac019367c5b820f70824a739c660659400e02ad483a5 |

Used the [RC03 build procedure and digest convention](native-rc03-ios-build.md) with a fresh mobile tree archive, npm ci --offline --no-audit --no-fund, npm run build, node_modules/.bin/cap sync ios, the recorded Package.resolved and the existing package cache. Both xcodebuild commands used -jobs 4 and signing disabled. Destinations were generic/platform=iOS and the isolated simulator by ID. Verified both storyboards, assets, plugin registration and symbols, framework architecture, bundle identifier and all nine bundled web files. Installed and launched via simctl and matched all 41 installed files. The targeted production command node_modules/.bin/playwright test tests/offline.spec.js --workers=1 passed 2/2 including cold offline demo denial.

Evidence stays under ignored output/local/rc-native-04. The full screenshot rendered.png SHA-256 is c8cffba717c8c7c2f1ce3e19840b22ec83a08beda18b2e9eb5747cd40f7e73bc. The unsigned device product is DerivedData/Build/Products/Debug-iphoneos/App.app. The signed artifact does not exist.

## Phone gate

The wired iPhone was paired and connected. Developer Mode was disabled, developer services unavailable, no valid development signing identity was visible and neither checked project had an assigned team. Account sign-in was not established by these checks. No device install or launch attempted. Owner must enable Developer Mode, restart and confirm, then select the authorized team in the isolated Xcode project's App target. Require owner approval for new certificate, registration or provisioning actions. Confirm bundle ownership before installation. No lesson access, native profile persistence or phone acceptance is claimed.

## Later physical shell check

27 December PKT, superseding the earlier phone gate. The owner enabled Developer Mode, selected the development team and approved signing locally. The completed RC04 device build passed strict deep signature verification, matched the selected team, development authority, embedded profile presence, bundle identifier and all nine frozen payload hashes. The same paired target had no matching app before installation. devicectl confirmed the installed app afterwards. Signed bundle file-list SHA-256 was 9b8109c7e788afa385854162ae00c37b8f02cc27edbfc83df7f58db50984d86c.

The automated launch failed. Following the owner's developer trust confirmation, the owner supplied a screenshot showing the physical iPhone profile form. This establishes shell launch only. No physical learner enrollment, signed import, persistence or course completion was verified. No signed binary, identifiers or provisioning material are included here.

# Android and Google Play preflight · 27 December 2026

**Status: SDK license decision required. No APK, AAB, emulator, Android device or Play upload verified.** The ordinary learner payload was staged from integration/ema-v3 at 7a0cce6f07849637ca434a8a5a05f3affe042914. No iPhone or private course session was accessed. The latest physical iPhone reset and reimport are unconfirmed.

## Build inputs and first action

On this Intel Mac the project-local Temurin JDK is 21.0.13.1. Command-line tools 19.0 run with it. The SDK contains cmdline-tools only. The installed-package query returned no rows, there is no licenses directory in this SDK and no AVD was found. The remote package listing succeeded. No license terms were accepted and no Android components were installed.

From the integration checkout root, the owner can review the prompts for only the packages needed by this build. No Android Studio or paid account is required for local compilation.

```sh
export JAVA_HOME="$PWD/output/local/int/jdk/Contents/Home"
export ANDROID_HOME="$PWD/output/local/int/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/bin:$ANDROID_HOME/platform-tools:$PATH"
sdkmanager --sdk_root="$ANDROID_HOME" --list_installed
sdkmanager --sdk_root="$ANDROID_HOME" --install "platform-tools" "platforms;android-36" "build-tools;35.0.0"
```

The install line is pending the owner's [SDK terms review](https://developer.android.com/tools/sdkmanager). Available revisions were 37.0.3, 2 and 35.0.0 respectively. The Gradle 8.14.3 wrapper is tracked, with no local distribution cached. The first native build needs normal Gradle and Maven dependency access. AGP 8.13.0 [defaults to Build Tools 35.0.0 and supports compile API 36](https://developer.android.com/build/releases/agp-8-13-0-release-notes). Java 21 matches the generated plugin compilation settings. Capacitor Android 8.7.1, Secure Storage 8.0.1 and community SQLite 8.1.1 declare API 24 minimum and compile API 36 in this project. Native dependency resolution and compilation are still untested.

For a disposable emulator on this Intel host the additional known packages are emulator 37.3.10 and system-images;android-36;google_apis;x86_64 revision 7. After owner review and approval for the large image, use the following in a fresh isolated Android user directory.

```sh
sdkmanager --sdk_root="$ANDROID_HOME" --install "emulator" "system-images;android-36;google_apis;x86_64"
avdmanager create avd --name EMA36QA --package "system-images;android-36;google_apis;x86_64"
"$ANDROID_HOME/emulator/emulator" -avd EMA36QA -no-snapshot -memory 2048
```

## Isolated verification and next build

The work area was output/local/android-7a0cce6. Archive mobile **and** docs/architecture for the pinned catalog test. Keep the Android and Gradle user directories isolated. No VITE variables, school origins, approval pins or course bytes were supplied to the ordinary build.

```sh
git archive 7a0cce6f07849637ca434a8a5a05f3affe042914 mobile docs/architecture | tar -x -C "$Z"
cp mobile/tools/check-android-payload.mjs "$Z/mobile/tools/"
export ANDROID_USER_HOME="$Z/android-user" GRADLE_USER_HOME="$Z/gradle"
cd "$Z/mobile"
npm ci --offline --no-audit --no-fund
npm test
node_modules/.bin/oxlint --no-ignore src tests
npm run build
node_modules/.bin/cap sync android
node tools/check-android-payload.mjs
```

Set Z to a new empty absolute directory first. The initial mobile-only archive missed the catalog evidence and the ignored output path hid lint inputs. Restoring the pinned docs and explicitly linting the isolated files resolved both. Results were 54/54 tests, lint clean, TypeScript and Vite build passed, two native plugins registered. The staged web payload had nine files totaling 386,436 bytes with checker digest 131bf99ef5c273744c43d7f22694b1c808e8e1f184912e1eadd393562a481eb0. A separate copy with an extra unauthorized .ema failed the checker. This compares staged bytes and rejects unexpected files and specific private markers. It does not certify the eventual binary or source rights.

Browser regression only, using disposable copies and original synthetic media. B denotes the integration root. These commands generate test-only web distributions. Never sync their output to a release build.

```sh
EMA_QA_PREVIEW="$B/output/local/media3" node tools/test-local-practice.mjs
node --experimental-strip-types tools/test-voices.mjs "$B/output/local/media4"
```

Chrome passed 3/3 in 18.3 seconds and 1/1 in 8.2 seconds. The learner used New practice profile without an invitation, rejected a bad signature and rollback, saved a unit and Urdu direction, reopened offline, navigated two preview pages and played synthetic MP3 audio. Two synthetic voices switched and persisted without generic speech. Demo entry stayed locked. The ordinary build was rebuilt and synced afterward. Android WebView, Keystore, SQLite, memory limits and real playback remain unverified.

After the SDK gate, in an isolated clean ordinary Android copy:

```sh
cd android
./gradlew --no-daemon -Pandroid.builder.sdkDownload=false :app:assembleDebug :app:lintDebug :app:bundleRelease
```

Expected outputs under app/build/outputs are apk/debug/app-debug.apk and bundle/release/app-release.aab. Release has no configured signing identity. Keep this AAB unsigned for inspection. Inspect the merged manifest, permissions, version, backup and network rules, FileProvider paths, WebView debugging and all native libraries. Verify SQLCipher Android 4.17.0, every packaged ABI and [16 KB page support](https://developer.android.com/guide/practices/page-sizes) with bundletool, ELF checks and an appropriate target. Compare final packaged web assets with staging. Never promote a debug build.

For functional QA, use a separate debug-only test build with ephemeral synthetic public practice pins and a matching synthetic file. The unconfigured ordinary build cannot admit a course. Use only an explicitly authorized disposable serial with adb -s "$SERIAL" install and adb -s "$SERIAL" shell am start -n org.ema.offline.pilot/.MainActivity. Start from the profile form, import via Android Files, verify bad bytes and cross-profile isolation, force-stop and reopen with networking off, switch voices and RTL, test low storage and process eviction, and confirm an update retains the encrypted library. Check minimum API 24 (Android 7.0) separately from an API 36 device. API level alone cannot establish WebView compatibility. [Chrome 137 added Ed25519 Web Crypto](https://developer.chrome.com/release-notes/137). Test actual WebView verification, secure random, IndexedDB, audio and decompression on older hardware before claiming support. Never bypass signature checks.

## Production decisions

- The project targets API 36, satisfying the [current Play phone target requirement](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-en). Confirm the permanent application ID before first upload. The current pilot ID is org.ema.offline.pilot, versionCode 1. Keep the name unchanged for this checkpoint.
- The 543,696,919-byte private iPhone collection cannot ship in an Android build. Keep the AAB small and use individually approved signed course downloads over trusted HTTPS after installation. Configure VITE_EMA_PRACTICE_ORIGIN, VITE_EMA_PRACTICE_PIN and VITE_EMA_PRACTICE_MANIFESTS only from the approved public service. Validate Android WebView origin, range resume, storage headroom and offline reopening. Check [compressed download limits](https://support.google.com/googleplay/android-developer/answer/9859372?hl=en) against the actual bundle. Keep all signing secrets off the client.
- No production catalog or approval set is configured. The ordinary EMA5 study gate in src/study.ts allows only Grade 2 Science up to ten units. Broader founder admission and its grade dashboard are private. A separately reviewed public multi-course contract, compatible packer and service, public clearance and Android acceptance are needed. Preserve original recording identities, missing-language notices, religious and official assessment holds and zero official credit. Do not reuse the founder flag, session or packages.
- After owner authorization, use [Play App Signing and a protected upload key](https://developer.android.com/studio/publish/app-signing), validate the signed release AAB, and review the [Families requirements](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en), age groups, privacy policy, [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), content rating and review access. Test internally before any rollout. [New personal accounts created after 13 November 2023](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) require at least 12 opted-in closed testers continuously for 14 days before applying for production access. Account status is unknown. No tester contact, account creation, signing key generation, upload or release occurred.

See [EMA6 reader verification](ema6-reader.md) for the subsequent opt-in multi-course path and Android staging checks.

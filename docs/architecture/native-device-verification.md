# Native verification · 15 December 2026

Intel x86_64 Mac, macOS 26.7.1. Command Line Tools at /Library/Developer/CommandLineTools. xcodebuild -version requires full Xcode. xcrun --sdk iphoneos --show-sdk-version found no SDK. No iOS build, signing, simulator or phone run. No iPhone, iPad or Android device identified by USB inspection.

Temurin JDK 21.0.13.1 and Android command-line tools 19.0 are isolated in output/local/int. Gradle wrapper 8.14.3, compile and target API 36, minimum API 24. Android SDK manager skipped platforms;android-36, build-tools;36.0.0 and platform-tools because the owner has not explicitly accepted the Google SDK license. No acceptance recorded. No adb, emulator, APK or Android signing evidence.

From mobile, npm run build and npx cap sync completed. Both shells detected @aparajita/capacitor-secure-storage 8.0.1 and @capacitor-community/sqlite 8.1.1. Native code paths request a nonsynchronizing device-only secret, derive a profile encryption key and write encrypted envelopes through the SQLite bridge. Android cleartext traffic and automatic backup are disabled in the manifest. Verify exclusions for device transfer separately. This is source and plugin registration evidence only.

## Required native matrix

Use an approved HTTPS service and pinned release key. Register exact WebView origins with the backend. Confirm Ed25519, secure random and Web Crypto availability before issuing invitations. Test two profiles with separate keys, cold restart without a network, SQLite compare-and-swap, failed migration, revocation, range interruption, WAV pause and restart, package rollback and encrypted history restore. Test storage exhaustion and process kill during rotation. Examine platform backups, reinstall and device loss. Capture OS, model, signing configuration and run logs for each. No native acceptance until those tests pass.

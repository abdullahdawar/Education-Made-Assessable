# RC02 · private native candidate

Freeze at the commit introducing [the manifest](native-rc02.json). Parent RC01 remains pinned at 7f68a894a0399234d1c09bab519cc9516a4cd866. Backend executable, rate policy, source inventories, H1 controls and credit rules unchanged. No new capacity or native acceptance claim.

## Retry contract

- Only a clean 429 on the initial session request allows automatic enrollment retry. The same device key stays in memory for up to five retries. Each wait is cancellable and capped at two minutes. Longer server delays stop the operation and retain the deadline. The client stores just a timestamp in local storage, with in-memory fallback. After restart enter the invitation again. Cancellation only stops waiting. A request already sent may consume an invitation.
- Numeric seconds and standard GMT dates set the minimum. Add randomized exponential delay starting at 1–2 s and reaching 30–60 s. Missing or malformed values use backoff alone. No automatic replay of ambiguous recovery, device registration or challenge verification. A failure after invitation consumption may require a fresh invitation.
- Manual, timer and online sync share the encrypted profile deadline and one in-flight operation. Pause retains work. Five consecutive failures pause automatic sync. Manual success after the deadline clears the pause. Retry preserves event IDs and obtains fresh signed nonces. Deadlines depend on device time. Device clock changes and WebView suspension need native testing.

## Evidence

RC01 reproduction instructions apply with native-rc02.json and a fresh staging directory under output/local. Run the Grade 1 command with EMA_THROTTLE=1. Use the standard Grade 6 command without injection. Only final1 is the Capacitor QA payload. Both successful runs use disposable invitations and independent test pins. Logs remain in ignored output/local/rc-native-02.

- Grade 1 Chrome production Portal → Library → Reader passed in 78.67 s. Synthetic fetch responses injected two session 429s and one changes 429 with a two-second minimum. Cancellation and resubmission spaced session starts by 3728 and 3055 ms. Pause, online event and manual resume produced a fresh nonce after 3464 ms. Successful requests reached the isolated server. All 63 offline units, bookmarks, signed downloads and six updates passed. No official outbox entries or credit.
- Grade 6 passed 58 offline units and seven signed updates in 43.39 s. Both clean builds matched byte for byte. All nine final1 files matched both synced Capacitor shells. Production preview passed 2/2 with node_modules/.bin/playwright test tests/offline.spec.js --workers=1, including cold offline demo denial.
- Encrypted synthetic outbox test verified Ed25519 requests, a cold profile reopen, denial one millisecond before the deadline, concurrent resume, stable event ID, distinct nonces and a single persisted duplicate receipt. This test uses a stub transport. Actual shared-NAT device performance remains unknown.
- Mobile npm test passed 23/23. Mobile node_modules/.bin/oxlint src tests integration passed. python3 -B mobile/tools/test_h1_export.py -v passed 2/2.

## iPhone first

Host inspected with sw_vers, uname -m, sysctl, df -h, xcode-select -p and xcrun --find simctl. Intel Core i9, macOS 26.7.1, 385 GiB available. Command Line Tools only. No simctl or authorized device confirmed. No licenses accepted or system tooling installed.

1. Owner downloads [Xcode 26.6](https://developer.apple.com/download/all/?q=Xcode%2026.6) for this [host and SDK](https://developer.apple.com/xcode/system-requirements). [Xcode 27 requires Apple silicon](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes). Move the expanded app to Applications, launch, review the license and install iOS support. Select it in Xcode Settings → Locations → Command Line Tools. Check the phone OS and destination compatibility before proceeding.
2. Add the owner's Apple account in Xcode Settings. Connect the unlocked test iPhone by cable, trust the Mac and pair in Window → Devices and Simulators. Enable [Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device) under Settings → Privacy & Security when prompted, restart and confirm.
3. Rebuild from frozen inputs with a phone-reachable private HTTPS origin, trusted certificate, matching public signing pin and allowlisted WebView origin. Loopback QA pins cannot enroll the phone. Rehash and sync the new build. Open mobile/ios/App/App.xcodeproj, select App → Signing & Capabilities → Automatically manage signing, choose the authorized team and confirm bundle ID availability. Select the paired phone and [run from Xcode](https://developer.apple.com/documentation/xcode/running-your-app-in-simulator-or-on-a-device). Test cold offline reopen, SQLite and keychain isolation, H1, shared-NAT waits, sync and signed update before acceptance.

Android fallback uses output/local/int/jdk/Contents/Home and output/local/int/sdk/cmdline-tools/bin/sdkmanager. Owner reviews [SDK licenses](https://developer.android.com/tools/sdkmanager) with --sdk_root pointing to output/local/int/sdk and --licenses. Required packages are platform-tools, platforms;android-36 and build-tools;36.0.0. Gradle wrapper 8.14.3 still needs its distribution.

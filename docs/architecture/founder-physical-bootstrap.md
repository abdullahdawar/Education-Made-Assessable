# Founder physical preflight · 27 December 2026

App B 0c56fd6a4b3a442364116f9cefced5133a928e68. Input A 41e2dde36635cae3c9edb9d4dff497236ed61a65. No phone interaction, installation, registration or content signing. The separate development project uses a newly generated org.ema.founder.* ID, display name EMA Founder QA, and the same development team as RC04 with automatic signing configured. Check the new ID is absent on the authorized phone before first installation. Preserve RC04. The only local profile matches the team but does not cover the new ID.

## Verified local artifact

Xcode 26.5 (17F42), iPhoneOS 26.5 SDK, generic iOS ARM64 Debug, minimum target 15.0. Local mode 0700 staging outside Git. The archive of the unsigned App.app was integrity tested, 2,334,576 bytes, SHA-256 97069ff25936185cf3ed726beec99b5519614d297041f75e3a53946b24228338. This is a pre-signing artifact. Rebuild from the isolated project for development signing. Never install this archive or reuse simulator outputs.

The locked npm and Package.resolved SHA-256 values were 9ee8e215f25cc8c1054c8b26f0ea4c5abaa3849ca22b0bd11027cc629c30bade and 674f98fc8a30ae5da80fcbcadee1817e4f2351cd1c763217baa04a3c9eb856da. Used an isolated clone of the existing Swift package cache. Empty school/public origins and pins, no founder session configuration. Confirmed embedded web payload equality, connect-src none, bootstrap text, SecureStorage, SQLite, both storyboards and debug inbox. No driver, embedded course, source media, sharing flags or provisioning profile. Preparation through unsigned build took 61 seconds. Local free space measured 337.14 GiB afterward.

Commands from isolated mobile and ios/App respectively

    npm ci --offline --no-audit --no-fund
    node_modules/.bin/tsc --noEmit
    node_modules/.bin/vite build --mode founder-bootstrap
    node_modules/.bin/cap sync ios
    xcodebuild -project App.xcodeproj -scheme App -configuration Debug -derivedDataPath "$M/DerivedData" -clonedSourcePackagesDirPath "$M/SourcePackages" -disableAutomaticPackageResolution -onlyUsePackageVersionsFromResolvedFile -skipPackageUpdates -jobs 4 -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build

The isolated project sets DEBUG EMA_FOUNDER_USB for Debug only. Xcode no longer supports -dry-run. Repeating the generic build with signing enabled and no provisioning updates stopped at the missing development profile. One valid Apple Development identity is present. No team change, certificate creation, account interaction or credential extraction.

## Independent comparison and next gate

The restricted snapshot includes only candidate plans, eligible reading, approved-slot practice inputs, the exact Grade 2 Science draft and the 6,230 digest-checked derivatives. From pinned B mobile, node tools/batch-plan.mjs "$DB" validated all 33 projections. The independent comparison regenerated every invalid template in memory, matched all course bodies and manifests byte-for-byte and matched the entire invalid index SHA-256 f9904e9b8aaca5d2e4b5511947989324fb5a883dd99ac4db472d5233c6a51b62. Counts are 317 unit positions, 782 lessons, 1,862 rounds and 1,721 recordings. Projected frames total 543,696,919 bytes. Never sign these templates.

When authorized to begin installation, connect and unlock the designated iPhone. Check bundle noncollision, then allow normal Xcode development provisioning for this app and device only. Resolve any owner prompt locally. Verify the signed product, install and open the bootstrap, and independently capture the displayed commitment. Use the same project, bundle and team for the subsequent founder-batch replacement. Follow founder-usb.md and A's ema-founder-practice-session.md. Physical session access must end by 31 December 2026 23:59 PKT (Unix 1798743540) or an earlier applicable bound, with rightsExpiry equal to until. This is a QA access limit. No final evidence, package signing or transfer until target, evidence, fresh key, exact independent live comparison and explicit digest approval. Delete temporary material at session end or expiry.

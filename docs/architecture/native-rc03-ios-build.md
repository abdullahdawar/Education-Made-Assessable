# RC03 iOS compilation · 26 December 2026

**Update — full device and simulator bundles built.** See [verified build and simulator launch](#verified-build-and-simulator-launch) below.

## Earlier incomplete build
 The [RC03](native-rc03.json) app commit is 67d476b67372adc6c9bcc91b092ac33771a846d5, mobile tree ee802053342830ea8f975bbc11a7ab752df2cc6b. No app change. This supersedes the license status in the [preflight](native-rc03.md). Xcode 26.5 (17F42) first-launch status returned 0. Both SDKs report 26.5. The Intel host has no installed CoreSimulator runtime.

The generic iOS destination was ineligible because Xcode reported missing iOS 26.5 platform support. Explicit App target compilation against iphoneos26.5 built five arm64 objects including both storage plugins. Both Main.storyboard and LaunchScreen.storyboard failed with “iOS 26.5 Platform Not Installed.” The partial App.app staging directory has all nine verified RC03 payload files and both plugin registrations but no complete application. Do not install or distribute it.

## Independent link check

Compiled AppDelegate.swift and SceneDelegate.swift against the iPhoneOS SDK and linked the five actual Xcode package objects. The final explicit SDK run produced no compiler or linker diagnostics. file and vtool reported arm64 Mach-O executable, IOS, minimum 15.0, SDK 26.5. nm confirmed main, SecureStorage and CapacitorSQLitePlugin. otool listed Capacitor, Cordova and SQLCipher frameworks. codesign reported unsigned. This verifies compilation and linkage only. No UI, secure storage, WebCrypto, enrollment or device execution was tested.

- Local output root is output/local/rc-native-03/ios-build. The standalone diagnostic executable arm64/App is 2,794,960 bytes. Its SHA-256 is 74dad126aa32175445189265f0afc752d15c31a5c75e3eeec35ba0ae0e55ea0b.
- Local logs include npm.log, web.log, cap.log, xcode.log, target.log, arm64/compile.log and arm64/link.log. An earlier diagnostic invocation inherited a macOS sysroot warning. Selecting iphoneos explicitly for both commands removed it and produced the same executable digest.
- [SwiftPM resolution](native-rc03-swiftpm.json) matches the four actual checkout revisions. Capacitor 8.7.1, KeychainSwift 21.0.0, SQLCipher 4.22.0 and ZIPFoundation 0.9.21 resolved with the locked local Secure Storage 8.0.1 and SQLite 8.1.1 plugins. Resolution file SHA-256 is 674f98fc8a30ae5da80fcbcadee1817e4f2351cd1c763217baa04a3c9eb856da.

## Recheck

Use a fresh isolated git archive of the candidate mobile tree. Set N to its absolute parent directory. For this offline compile check only, set VITE_EMA_ORIGIN and VITE_EMA_PIN to the manifest loopback and final1 public pin. The test signer is retired. A phone requires a new approved HTTPS service, matching pin and new payload digest. After initial resolution, preserve the recorded SwiftPM file as App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved. Run the two build commands independently.

```sh
cd "$N/mobile"
npm ci --offline --no-audit --no-fund
npm run build
node_modules/.bin/cap sync ios
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -destination 'generic/platform=iOS' -derivedDataPath "$N/DerivedData" -clonedSourcePackagesDirPath "$N/SourcePackages" -jobs 3 CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
xcodebuild -project App.xcodeproj -target App -sdk iphoneos26.5 -configuration Debug -clonedSourcePackagesDirPath "$N/SourcePackages" -disableAutomaticPackageResolution -jobs 3 SYMROOT="$N/TargetBuild/Products" OBJROOT="$N/TargetBuild/Intermediates" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
```

Diagnostic only, after package compilation in the isolated output directory:

```sh
cd "$N"
mkdir -p arm64 probe
P="$N/TargetBuild/Products/Debug-iphoneos"
export SDKROOT="$(xcrun --sdk iphoneos --show-sdk-path)"
xcrun --sdk iphoneos swiftc -sdk "$SDKROOT" -target arm64-apple-ios15.0 -module-name App -swift-version 5 -parse-as-library -Onone -whole-module-optimization -F "$P" -I "$P" -module-cache-path "$N/probe/ModuleCache" -emit-object mobile/ios/App/App/AppDelegate.swift mobile/ios/App/App/SceneDelegate.swift -o arm64/App.o
xcrun --sdk iphoneos swiftc -sdk "$SDKROOT" -target arm64-apple-ios15.0 -F "$P" -Xlinker -no_adhoc_codesign -Xlinker -rpath -Xlinker @executable_path/Frameworks -framework Capacitor -framework Cordova -framework SQLCipher arm64/App.o "$P"/*.o -o arm64/App
shasum -a 256 arm64/App
```

The initial gate was owner-approved [iOS platform support in Xcode Settings → Components](https://developer.apple.com/documentation/xcode/downloading-and-installing-additional-xcode-components). Check available destinations and runtimes again. Retry the generic unsigned build with the recorded resolution. Require a complete bundle before following the device matrix in the preflight. No signing, trust changes or runtime downloads performed.

## Verified build and simulator launch

26 December 2026, PKT. The iOS 26.5 runtime (23F77) became available at the 23:40 check. Xcode 26.5 (17F42) completed both generic Debug destinations with code signing disabled. The frozen app remains 67d476b67372adc6c9bcc91b092ac33771a846d5. The archived project, mobile sources, npm lock, all four resolved Swift checkout revisions, recorded Package.resolved and nine QA payload files matched. No browser acceptance rerun.

| Product | Architecture | Files | Bundle SHA-256 |
|---|---|---:|---|
| Debug-iphoneos/App.app | arm64 | 39 | 2242217248fff37a9c45674cbb8b686d0c369f6041145df824d5f29a9ab0adcd |
| Debug-iphonesimulator/App.app | x86_64, arm64 | 41 | e0f752f42a0c79abd01c1f7c85fbf1d8d483b1a282006b81aec481a65cd4cc18 |

Both bundles identify as org.ema.offline.pilot, build 1, minimum iOS 15. Verified compiled Main and LaunchScreen storyboard directories with nib files, Assets.car, executable and debug library slices, Capacitor, Cordova and SQLCipher frameworks, both registered plugin classes and linked symbols. codesign reported unsigned and no embedded provisioning profile was present. The AppIntents metadata warning was nonfatal. Bundle digests hash sorted UTF-8 lines of lowercase file SHA-256, two spaces, bundle-relative path and LF. They identify these artifacts, without implying deterministic native builds.

Outputs under output/local/rc-native-03/ios-build use DerivedData/Build/Products for both bundles. Under component-recheck, RC03-unsigned-iphoneos.zip SHA-256 is ffc75ccb4c06103a632fa423afdff4ca6f03a2ba4a675226c32e4425a10b8cd2. All 39 archived file hashes matched. This is a QA zip, unsuitable for installation on a phone. The previous TargetBuild staging directory remains incomplete.

### Execution evidence

A newly created isolated iPhone 16 simulator booted successfully. Installed the unsigned simulator app and checked all 41 installed file hashes. Launched, observed the empty Open a profile form, terminated the process and relaunched with a distinct PID. The profile screen returned. The simulator was shut down after verification.

- Both launches initially showed white content before rendering. On both rendered screens the header overlapped the iOS status bar and Dynamic Island. The form remained visible. Track safe-area layout and startup delay before phone acceptance. No frozen code changed.
- Local screenshots portal2.png and relaunch.png have SHA-256 values 0f5dc53f5a90d6dc6b6d0b96e69b4478260fe464361e29f52b9b94a110bdea66 and 395c4aaf78c01718ff9f2c63e850b87f7a6fa80930c5e1e4767b7a598e4a7fed. Build, verification and launch logs remain in component-recheck. Unsigned simulator logs included entitlement and voice lookup errors. No Keychain or speech success inferred.
- No profile created. The frozen loopback pin has no active signer and the disposable browser service depends on a test certificate exception. No exception was used. Authenticated enrollment, SQLite, Keychain, WebCrypto, offline saved-profile recovery and sync remain untested on iOS. Require a fresh build with a trusted private endpoint and corresponding public pin. Physical phone testing also requires owner pairing and authorized signing.

### Successful commands

From the resolved project above, with N pointing to the existing isolated build root, run these commands only on an authorized test host. The test used a fresh simulator, never an existing personal device.

```sh
cd "$N/mobile/ios/App"
for platform in iOS 'iOS Simulator'; do
  xcodebuild -project App.xcodeproj -scheme App -configuration Debug -derivedDataPath "$N/DerivedData" -clonedSourcePackagesDirPath "$N/SourcePackages" -disableAutomaticPackageResolution -skipPackageUpdates -jobs 3 -destination "generic/platform=$platform" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
done
id="$(xcrun simctl create "EMA RC03 QA $(date +%H%M%S)" com.apple.CoreSimulator.SimDeviceType.iPhone-16 com.apple.CoreSimulator.SimRuntime.iOS-26-5)"
xcrun simctl boot "$id"
xcrun simctl bootstatus "$id"
xcrun simctl install "$id" "$N/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
xcrun simctl launch "$id" org.ema.offline.pilot
# Wait for the rendered form before capturing each screenshot.
xcrun simctl io "$id" screenshot "$N/component-recheck/portal2.png"
xcrun simctl terminate "$id" org.ema.offline.pilot
xcrun simctl launch "$id" org.ema.offline.pilot
xcrun simctl io "$id" screenshot "$N/component-recheck/relaunch.png"
xcrun simctl shutdown "$id"
```

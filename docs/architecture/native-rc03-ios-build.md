# RC03 iOS compilation · 26 December 2026

**Incomplete device build.** The [RC03](native-rc03.json) app commit is 67d476b67372adc6c9bcc91b092ac33771a846d5, mobile tree ee802053342830ea8f975bbc11a7ab752df2cc6b. No app change. This supersedes the license status in the [preflight](native-rc03.md). Xcode 26.5 (17F42) first-launch status returned 0. Both SDKs report 26.5. The Intel host has no installed CoreSimulator runtime.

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

Next gate is owner-approved [iOS platform support in Xcode Settings → Components](https://developer.apple.com/documentation/xcode/downloading-and-installing-additional-xcode-components). Check available destinations and runtimes again. Retry the generic unsigned build with the recorded resolution. Require a complete bundle before following the device matrix in the preflight. No signing, trust changes or runtime downloads performed.

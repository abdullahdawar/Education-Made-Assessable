# Stream B · 13 December 2026
Branch feature/v3-offline-architecture based on 36ae8df. Architecture checkpoint ebc0b44. Start with ema-v3-master-architecture.md and mobile-architecture.md. Copy backend-session.md to the independent backend session.

## Implemented
Standalone mobile React pilot with Capacitor shells, native SQLite adapter, IndexedDB, service worker, embedded course installation, English local speech synthesis, counter activity and four original practice forms aligned to the counting and number names chapters. One anonymous local profile. Each durable submission is pending and contributes once per form to provisional progression. Go interfaces and practice grading helper only.

## Evidence
30 existing frontend tests and build passed. Go tests passed with classroom and disposable database integrations disabled. Mobile TypeScript build and Capacitor sync passed for both targets. Node tests cover fake IndexedDB and real in-memory SQLite via a bridge substitute, including rejected input, failed writes, repeats, ordered replay and unlock recovery. Chrome offline reload and reopening unit two passed at 375 px. A separate Chrome process shutdown and cold start with networking disabled restored both submissions and the second unit unlock.

## Open gates
No full Xcode installation or Android SDK found in standard locations. Compile both apps and verify SQLite bridge, installed offline voice playback, kill recovery, low storage and upgrades on phones. No native or audible acceptance yet. Browser storage can be evicted. Pilot DB is unencrypted and unsuitable for personal data. Add profile isolation, encryption, migration and backup before enrollment. Next integrate Go adapters, receipts, authenticated pull, signed updates and reviewed content mappings. Test all language renderers, 39-course scale and 180-day endurance. No production acceptance.

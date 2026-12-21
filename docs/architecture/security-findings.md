# Integration security review · 15 December 2026

## Verified controls

The signed request target includes the exact escaped path and query. Body bytes and bearer text are hashed before signing. Each authenticated request uses a fresh nonce. AUTH-01 recovery requires the original credential, original signing key and a distinct proof after an ambiguous response and a denied ordinary retry. The backend limits recovery to five minutes and one successful recovery. An initial ordinary 401 cannot trigger recovery on its own.

Profile records use AES-GCM with fresh 96-bit IVs, profile ID and sequence as authenticated data, 600,000 PBKDF2 SHA-256 iterations and a random salt. The native design adds a platform-stored secret. Browser keys, device credentials, progress and packages are encrypted together at rest. A failed compare-and-swap keeps the prior state. Practice choice checks and grading are separate from official grading. The integration pipeline projects lesson text and bounded commands only.

## Open risks and owners

- Mobile engineering must address browser code injection, offline passphrase guessing, application inactivity lock, simultaneous-tab refresh and device extraction. A local alias hash can reveal common names. Use opaque aliases. The signing key is exportable during creation and decrypted in application memory while unlocked. This is not hardware-bound signing.
- If a recovery response is lost or a process exits before saving credentials, re-enrollment and trusted revocation can be necessary. A connection reset can appear as an ordinary unauthorized response after an invisible network retry. Preserve the outbox. Diagnostic UI exposes request IDs only.
- The client enforces declared sizes and complete hashes. It still needs bounded image decoding, transport memory profiling, filesystem-backed streaming at scale, post-expiry rights policy and protection against restoration of a whole old local profile. Server withdrawal cannot immediately recall downloaded data.
- Operations must provision trusted TLS, exact origins, release pins, production identity, monitoring, staffing and retention policies. Keep review approvals separate from signing authority. No production configuration, independent penetration assessment, school approval or release credentials were verified here.
- Media and curriculum owners must approve rights, wording and voice quality. No private exams or reviewed classroom recordings are authorized by these tests.

See backend-security-audit.md, backend-threat-model.md and student-data-protection.md for the backend review.

## 21 December integration findings

The authenticated reference uses two public counting trays because a legacy demo question also occurred in the historically exposed Grade 1 material. It does not import the old tests or key pages. This does not resolve the earlier exposure. Keep the old demonstration fixture isolated pending retirement review. Do not rewrite repository history or alter existing student records.

The integrated publisher now requires individual reviewed digests for PDF and SVG. Header checks, tag screening, passive element checks and a test digest do not establish safety or publication rights. Obtain independent PDF sanitization and rendering review before production. The authenticated reader stores the earliest signed resource expiry and hides a release at expiry while retaining history. Existing installations predating expiry metadata need a refreshed signed release. A manipulated clock, restored old profile or previously downloaded standalone PDF is outside this protection.

Encrypted persistent rotation intent and stale-writer checks reduce interrupted-session risk. The isolated tests cover recovery and stale state, without a simultaneous physical WebView exercise. Local teacher responses are confidential device-only data. They are outside the objective event backup and sync endpoint. Obtain consent, retention and reviewer policy before school use. No distribution-cleared recordings were identified. Grade 1 classroom approval alone cannot authorize offline redistribution.

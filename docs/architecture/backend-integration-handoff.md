# V3 integration handoff and contract register

14 December 2026 • feature/v3-backend-services • baseline d1dad53b7d9886e2c46285d9058485abc4f7c2aa

For the integration/ema-v3 maintainers. Mobile adoption, mobile fixture checks and physical device tests remain pending. Keep V2 separate. All paths use the /api/v3 prefix over verified TLS.

## AUTH-01 • Lost enrollment and rotation responses

Previously a committed POST /sessions or POST /sessions/refresh whose response was lost required re-enrollment. Ordinary requests and successful responses are unchanged. A duplicate normal request still fails with 401. After an ambiguous transport failure, retry the normal request first in case the original transaction did not commit. If it returns 401, send the following separate recovery request while the short window remains open. Serialize requests per profile. Never attach a recovery signature to the initial request.

| Endpoint | Recovery JSON fields | Purpose |
|---|---|---|
| POST /sessions | enrollmentCode, devicePublicKey, recoveryProof | enroll |
| POST /sessions/refresh | refreshToken, recoveryProof (omit proof) | refresh |

Use the **original** invitation or refresh token and original device key. Sign the following UTF-8 bytes with Ed25519, separating lines with LF and omitting a trailing LF.

```text
ema-v3-recover
PURPOSE
SHA256_HEX_OF_TEXTUAL_CREDENTIAL
```

Use lowercase hexadecimal and unpadded base64url signatures. [Synthetic verification vectors](../../backend/internal/v3/testdata/recovery.json) use credential as the input string and devicePublicKey as the verifier. See TestRecoveryFixture and TestRecovery. No signing key is distributed.

On 200, atomically replace learnerId, accessToken and refreshToken in secure storage, then erase the previous credential. Discard any delayed original response. Enrollment remains pending and needs a new registration challenge and verification. Recovery replaces both tokens without creating another device. Recovery lasts at most 300 seconds from issuance and ends on original credential expiry, verification for enrollment, newer rotation, revocation or successful recovery. Only one recovery can win. A missing or expired record returns 401, invalid signature 403, conflicting refresh proof fields 400. On loss of the recovery response or exhausted recovery, use trusted re-enrollment and revoke the stranded device. Preserve pending offline data. If the device key and token are both compromised, revoke the device immediately.

Reapply idempotent 001_backend.sql to the isolated V3 schema before deploying the handler. It adds v3_recovery. During application rollback, leave the table in place, disable recovery in clients and invalidate outstanding recovery rows before enabling the feature again. Never use 001_down.sql to roll back a live service. Pre-upgrade rotations have no recovery entry.

## AUTH-02 • Device key validation

Previously a 32-byte encoding alone passed initial validation. New enrollment rejects malformed, noncanonical and small-order keys with 400 on a valid invitation. Proof checks reject such stored keys. Use standard generated Ed25519 keys and re-enroll affected profiles with a fresh pair. See TestDeviceKeyValidation.

## HTTP-01 • Origin, request and load controls

Previously clients depended on gateway throttling and had no handler-level WebView origin negotiation. Supply exact approved origins to the service before testing WebViews. Requests with an unapproved Origin return 403. Keep native TLS verification enabled. Send single Authorization, X-Nonce, X-Proof and Range headers. Use only one after parameter on changes or one base parameter on manifest, with no unrelated query parameters. Invalid requests may return 400. On 429 with retryable true, honor Retry-After in seconds and add jitter. Keep batches at 1–100 events, preserve event IDs and use a fresh proof and nonce per attempt. Report X-Request-ID for support without sharing tokens or answers. See [guard tests](../../backend/internal/v3/guard_test.go).

## HTTP-02 • Embedded pilot compatibility, 15 December

The integration branch advanced from 7890018 to 0b62c07a50790fe016932b9e7fa2ab98ccdf787a. Source inspection of backend/integration/pilot_test.go shows same-listener TLS UI hosting without Config.Origins. A blanket origin denial would reject browser POSTs. TestEmbeddedPilotOrigin covers the retained case where the Origin exactly matches HTTPS, Host and the actual loopback socket with no configured list. The service executable always requires explicit origins. The pilot client still uses the original refresh proof. No mobile or integration files changed. Run the integrated pilot on its own isolated profile after combining branches and exercise AUTH-01 before enabling recovery.

## CONTENT-01 • Range limits and audio

Existing response body, digest, signature and range semantics remain. Previously unbounded range lists are limited to eight entries and 512 bytes in one Range field. Excess returns 416, duplicate header fields return 400. Use one range per request and a fresh proof. Use the TestPublishedAsset and TestApprovedPCM fixtures. Split JSON assets larger than 4 MiB before release. PCM WAV is optional, subject to approval and compatible readers. Keep audio out of the pilot until explicitly cleared.

## BUILD-01 • Shared module

Use Go 1.27.5 or later reviewed patch. Apply additive schema before starting the new handler. Existing learner requests require no new fields. No educator or platform routes are exposed to clients.

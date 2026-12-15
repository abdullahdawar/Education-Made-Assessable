# V3 backend integration notes

## Contract review before implementation
- The mobile document reserves 8293 and ema_v3_dev. The backend assignment overrides these with loopback 8393 and ema_v3_backend_test. No change to V2.
- Identity.Register takes a learner ID without a session binding. Sync.Commit lacks the signed request. Distribution.ReadRange lacks representation length. Keep contracts.go intact and implement a request-scoped HTTP boundary with authenticated SQL transactions. Never expose those raw IDs as credentials.
- Enrollment issues tokens before verification. Bind each invitation to one learner and each token pair to one pending key. Only registration and verification work before activation. New devices need fresh invitations. Specify refresh proof and self revocation below.
- Protocol says return stored receipt, API says duplicate. Return duplicate for accepted retries with original score. Keep original accepted receipt in feed. Conflicts never replace it. Persist rejected valid-ID events for quarantine. Unknown versions require reviewed resubmission under a new ID. Malformed identifiers have no durable identity and reject the batch.
- Receipt alone cannot rebuild progression. Include event alongside receipt on pull. Scope form uniqueness by course and unit because mobile repeats a/b. Keep every historical definition and event without pruning. No cursor expiry while history is complete.
- The server cannot sign arbitrary deltas with an offline release key. Supply pre-signed variants and fall back to full. Include the complete target inventory even for deltas so clients fetch only missing hashes.

## Mounting and provisioning

Build a handler with NewHandler(Config{DB: db, CursorKey: secret, ReleaseKey: lookup, Packages: releases}). Supply a dedicated connection pool, stable random cursor MAC key of at least 32 bytes, pinned Ed25519 public-key lookup by keyId and reviewed immutable releases. Never supply release private keys. Now and Random default to time.Now and crypto/rand.Reader. Inject concurrency-safe substitutes in tests. Serve the handler directly with TLS on 127.0.0.1:8393 for local integration. Preserve the complete /api/v3 prefix. V2 routes and mobile sources are unchanged.

An authorized provisioning process creates a v3_learners UUID and v3_grants rows, inserts immutable approved practice definitions into v3_practice and calls IssueInvitation. Each options_json maps allowed choice strings to booleans with exactly one correct choice. Review the catalog before insertion. Never load an official exam or a protected key. Keep these tables private to trusted services. Deliver each random invitation through a private channel. Only its digest is stored. Use RevokeDevice from an authorized administrator workflow for lost devices. These helpers have no public administration routes.

## Mobile handoff

All routes below use /api/v3. JSON requests are capped at 256 KiB. Use lower camel case, raw URL-safe base64 without padding for binary values, lowercase hex for SHA-256 and UTF-8 for signed text. TLS is mandatory. Keep the device signing key and refresh token in platform secure storage per profile. No V2 cookies.

1. POST /sessions with {enrollmentCode,devicePublicKey}. Use a fresh Ed25519 key pair per profile. Invitation expires in 15 minutes. Store {learnerId,accessToken,refreshToken}. Access lasts 900 seconds and refresh lasts 365 days. Use the one-time [recovery protocol](../../../docs/architecture/backend-integration-handoff.md) for an ambiguous committed enrollment.
2. POST /devices with {publicKey,platform} and Authorization header Bearer ACCESS. Key must match enrollment. Sign the returned deviceId and five-minute challenge as the three LF-separated lines below with no trailing LF. POST /devices/verify with {deviceId,signature} and the same bearer. Only the latest challenge is valid.

```text
verify
DEVICE_ID
CHALLENGE
```

3. For every active-device request including GET, send Authorization, X-Nonce (fresh random 32 bytes encoded as above), and X-Proof (Ed25519 signature over the following six lines, no trailing LF). Sign the exact escaped path including query, and the exact transmitted body bytes. For GET use the digest of empty bytes. Hash the textual access token without Bearer. Never reuse a successful nonce. A repeated nonce yields 409.

```text
ema-v3
METHOD
/api/v3/changes?after=CURSOR
SHA256_ACCESS_TOKEN
NONCE
SHA256_BODY
```

4. POST /sessions/refresh with {refreshToken,proof}. Proof signs the word refresh, one LF and the SHA-256 hex digest of the textual refresh token. No bearer needed. Serialize refresh operations and replace both tokens atomically. Old credentials immediately stop working. Use the same recovery protocol with the refresh purpose for a lost response. POST /devices/revoke with {deviceId} and active proof invalidates both credentials for that device.
5. POST /sync with {deviceId,events}. Send 1–100 Event objects matching contracts.go. Use a stable lowercase UUID per event. Include course, revision, unit, form, version and choice. Strip local score. The server rejects unknown fields and binds the learner to the credential. Structural errors or denied grants roll back the batch. A learner row lock serializes concurrent devices. Each first event stores its normalized digest, event and receipt together, with one credit per learner/course/unit/form across all versions. Scores are server-calculated integers. Only accepted or duplicate results acknowledge success. Quarantine invalid, unknown_version and conflict. An ID conflict retains the original feed entry. For transport loss retry unchanged events with a fresh nonce.
6. GET /changes without a cursor starts recovery. GET /changes?after=CURSOR returns up to 100 ordered {event,receipt} pairs in changes, plus next and more. Save next with the local merge in one transaction. Merge by UUID, retain pending work, count distinct accepted forms and keep practice separate from official progression. Restart without cursor on 410. Back off on 503 or gateway 429. Resolve 401 by refreshing and 403 by checking device binding and grants.
7. GET /courses/{course}/manifest with optional ?base=FULL_DIGEST. Verify X-Manifest-Signature over exact response bytes against the pinned key. Compare baseDigest, schema, minimumReader and revision with local state. Retain X-Full-Digest for the next update. ETag supports If-None-Match. Supply one full Package per course and optional signed delta Packages with identical target inventory and no additional blobs. Unknown bases receive full metadata. GET /blobs/{sha256} supports Range and conditional retrieval. Validate all lengths and hashes before atomic activation. HTTP 416 indicates an unsatisfiable range.

The loader verifies signatures, inventory, declared lengths, hashes, MIME types, relative paths and at least 180 days of rights (rightsExpiry is Unix seconds). It accepts JSON, plain text, PNG and JPEG up to 64 MiB per blob. The production loader additionally requires independent active pins, limits JSON to 4 MiB and allows only approved canonical PCM WAV up to 16 MiB. See [publishing](../../../docs/architecture/backend-content-publishing.md). Only the current release is served per course. The trusted publisher must enforce advancing revisions, rights clearance and absence of private material. Signed bytes alone cannot establish educational approval.

## Migrations and verification

From a clean registered checkout run backend/internal/v3/verify.sh as an unprivileged user with Go, MySQL server and client tools on PATH. The script requires a writable output/local directory, mysqldump, a socket-compatible checkout path and free loopback port 8393. It initializes a private, socket-only MySQL instance, creates only ema_v3_backend_test and shuts down on exit. The test validates both database name and server data directory before any DDL. Do not point the scripts at a classroom instance.

The script uses a fresh output/local/v3.XXXXXX directory per run. The following historical command applies only to a separately verified legacy disposable instance at output/local/v3/test.sock.

```sh
mysql --no-defaults -uroot -S "$PWD/output/local/v3/test.sock" ema_v3_backend_test < backend/internal/v3/migrations/001_backend.sql
```

The migration uses InnoDB and CREATE TRIGGER IF NOT EXISTS. Reapply for interrupted DDL. Rollback with the same command substituting 001_down.sql only in the disposable database. This drops all V3 data. The suite applies down, up twice and down on cleanup. A transaction rollback test rejects a second malformed event and verifies zero events and credits.

### Executed 13 December 2026

Manual setup used the worktree's output/local/v3 directory, a private socket and MySQL Community 26.7.0. Final commands from backend:

```sh
export EMA_TEST_DB=0 EMA_V2_DISPOSABLE_TEST=0
EMA_V3_TEST=0 go test -count=1 ./...
go vet ./...
EMA_V3_TEST=1 go test -count=1 -v ./internal/v3
EMA_V3_TEST=1 go test -race -count=1 ./...
```

All returned zero. Unit runs passed cmd/api and internal/v3. Vet produced no diagnostics. TestValidation, TestBackend and TestPractice passed. Race runs passed cmd/api in 3.140s and internal/v3 in 5.426s. An earlier race build overlapped a test import edit and failed to import sync/atomic. Two subsequent full race runs passed. Tests exercised twelve concurrent deliveries from two devices, one accepted receipt, duplicate recovery, 104 ordered feed entries, cross-profile rejection, altered body, replay, expiry, rotation, revocation, historical grading, immutable records, signature/hash rejection, delta fallback, 304, 206 and 416.

### 15 December hardening checkpoint

See the [verification report](../../../docs/architecture/backend-hardening-report.md), [service configuration](../../../docs/architecture/backend-production-configuration.md), [release gates](../../../docs/architecture/backend-release-readiness.md) and [mobile contract register](../../../docs/architecture/backend-integration-handoff.md). Use Go 1.27.5 or a newer reviewed patch. Build cmd/v3 separately from cmd/api. No classroom wiring.

Reapply 001_backend.sql under a controlled V3 migration identity before upgrading. This adds v3_recovery, v3_staff, v3_membership and v3_assignments. Bootstrap membership using server-owned learner IDs, opaque 16-byte institution IDs and verified nonzero 16-byte staff principals. StaffService is for a separately authenticated operator process with a shared limiter. Educators may invite assigned learners in their own institution. Institution administrators may invite and revoke in their own institution. No public staff endpoint, platform bypass or official grading exists. Direct helpers are trusted bootstrap operations only.

Nonces are deleted under the device lock when the token pair is replaced. Abandoned and revoked devices may retain nonces. Only one spent digest per device can authorize recovery, for at most five minutes. Never prune assessment versions, events or deduplication evidence during the supported restoration window. Production retention, privacy review and encrypted off-site recovery remain open.

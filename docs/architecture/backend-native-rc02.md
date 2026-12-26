# RC02 private device service and recovery drill

**Status: loopback evidence only.** No device endpoint, certificate, operator account, invitation or distributable package was provisioned. H1 and all independent approvals remain in force. Never use held material, pupil records or classroom credentials.

## Reproduce without a phone

From the registered backend worktree root with local Go and MySQL tools available, run

```sh
GOMAXPROCS=2 EMA_V3_DEVICE_DRILL=1 nice -n 18 sh backend/internal/v3/verify.sh
```

Set the flag only for this invocation. The wrapper creates an isolated socket-only MySQL instance, runs the existing restart and restore tests, applies 001_backend.sql to the disposable schema, then runs TestDeviceService. It shuts the instance down on exit. Keep the ignored output directory private. Never reuse its database or credentials.

The final run recorded in output/local/rc02-device-final.log passed TestRecoveryAfterRestart (0.20 s), TestOfflineRestore (3.11 s) and TestDeviceService (0.05 s). The socket and PID file were gone after exit.

- The service drill uses the actual settings parser, publishing checks, learner handler and readiness query. A fresh Ed25519 key signs a synthetic g1-science manifest and the loader checks its digest and disk-backed course.json. Synthetic review labels have no authority outside this test. The service uses a random-password role with table-specific privileges. Only the fixture administrator bootstraps a synthetic learner, grant and one-time invitation.
- The loopback HTTPS test client trusts only its fixture server for this connection. Both health probes returned 204. The allowed WebView preflight returned 204. An unapproved origin received 403 before consuming the invitation. Enrollment returned 200. A different publishing key prevented handler startup. Recreating the service with the original policy restored readiness. Replaying the consumed invitation returned 401 and exactly one device row remained.
- The separate restart test recovered a lost refresh once, denied replay and stale credentials, and deduplicated a queued event. The existing restore drill authenticated a 1,627,036-byte dump and rejected tampering. It restored 3,600 synthetic events on the same isolated instance, checked historical receipt replay and version preservation, and finished with sequence 3,601 and one credit.
- The fixture swaps the DB connector to the verified Unix socket and uses a test TLS listener. It does not launch the supervised binary, validate deployed certificate chains, verify a phone download, complete native device verification or prove off-host disaster recovery. The restore and service tests use separate synthetic state.

## Pin the candidate before provisioning

RC02 commit `b9b1ef5831140f42c6ce9b392630f9b781e42701` has backend tree `ddb99a2d86f80cd994606442ac18917f8469bfd3`. Its backend differences from C at b1c9e86 are tests and verification scripts only. Inspect the frozen mobile client and native-rc02.json at that commit. Use final1 as the reference, never the independent final6 browser pin.

The frozen origin https://127.0.0.1:8493 addresses the phone itself. Its ephemeral browser signing key cannot be assumed available. A reachable private origin and fresh key require a separately identified QA rebuild from RC02 source. Do not relabel it with the frozen artifact hash.

| Setting | Device QA value |
|---|---|
| VITE_EMA_ORIGIN | Canonical https:// hostname of the private ingress, no path, trailing slash, query, credentials or redirect. The client appends /api/v3 routes, omits cookies and times requests out after 30 seconds. |
| VITE_EMA_PIN | Raw 32-byte Ed25519 release public key encoded as unpadded base64url. This authenticates packages independently from TLS. |
| Policy keys.pilot | Same public bytes encoded as standard padded base64. Never include the signing secret in service configuration or app builds. |
| Policy origins | Exact observed WebView origin only. Start with capacitor://localhost for the iOS fixture. Confirm the actual Origin on device before enabling it. For Android verify https://localhost separately. No null, wildcard or arbitrary reflected origin. |

## Owner and operator prerequisites

1. Obtain an authorized test phone, named operator, test window and approval for the isolated host and device route. The owner handles Xcode 26.6, licensing, Apple sign-in, signing team, pairing, developer permissions and device trust prompts. Confirm Web Crypto Ed25519 support and correct clocks. No cloud purchase is required by the drill.
2. Obtain control of private DNS under an approved domain, a valid hostname-matching certificate chain already trusted by the device, and a managed private device tunnel or equivalent device-specific access control. Require a dedicated test identity and deny all other clients. Keep public and general LAN ingress closed. Verify denial from an unauthorized peer before issuing any code. Do not install roots, bypass TLS verification or expose the Go listener. Origin checks alone cannot restrict devices.
3. Use an isolated host and fresh MySQL instance with no routes to classroom or production data. Follow [deployment](backend-deployment-guide.md) for the migration role and per-table runtime privileges. Verify schema name, all nine runtime tables, foreign keys, triggers and TLS hostname before enabling traffic. Deny runtime access to staff data and DDL. Keep provisioning, backup, migration and service credentials independent.
4. Secure independent approval of the synthetic package and invite scope. Use only invented public practice with a fresh synthetic learner UUID and course grant. Keep all official assessments disabled. Never use a legacy demo package or a previously exposed asset.

## Private service settings and bring-up

Use [the configuration reference](backend-production-configuration.md). Inject these settings through a private supervisor, never source control, app storage or command-line secrets.

| Variable | Required value |
|---|---|
| EMA_V3_ENV | test, selecting ema_v3_test on the dedicated host. Never use the wrapper's ema_v3_backend_test. |
| EMA_V3_DB_ADDRESS | Private MySQL DNS hostname and port with verified TLS |
| EMA_V3_DB_USER, EMA_V3_DB_PASSWORD | Database-scoped non-root runtime identity and vault secret |
| EMA_V3_CURSOR_KEY | Independent 32 random bytes, raw base64url, preserved across restart and restore |
| EMA_V3_CERT, EMA_V3_TLS_KEY | Read-only service chain and restricted private key for verified proxy-to-loopback TLS |
| EMA_V3_STORE, EMA_V3_POLICY | Read-only immutable SHA-256 object directory and protected JSON policy path |

1. Apply backend/internal/v3/migrations/001_backend.sql with the migration identity. Seed the synthetic learner and v3_grants row. For graded practice provision matching synthetic v3_practice versions independently. Check rights and [publishing rules](backend-content-publishing.md). Use schema 1, minimumReader 1, keyId pilot, a valid course ID, matching revision, units and forms and a course.json accepted by RC02 packages.ts. Use rights extending beyond the 180-day client horizon. Keep signed manifest bytes exact. Record the full SHA-256, revision, real review and rights references and PublicPracticeOnly in active. Encode releases[].manifest and signature as standard base64. Do not enable custom quotas.
2. Build from the verified backend tree with go build targeting ./cmd/v3. Start the unprivileged supervised service on its fixed 127.0.0.1:8393 listener. Verify /livez and /readyz internally over trusted HTTPS using the certificate hostname and loopback resolution. Require 204 from both. Reject a bad signing key in isolated preflight. Keep private ingress closed on any failure.
3. Route only /api/v3/ through the authorized private ingress. Verify upstream TLS using the service certificate name. Preserve request URI, body, proof headers, OPTIONS, Range, Retry-After and manifest headers. Leave trustLocalProxy false unless the dedicated proxy replaces X-Real-IP with one verified source. Exclude credentials, bodies and query strings from logs. Keep health endpoints internal.
4. Stream B builds with the two public VITE values above, runs npm run build and the local Capacitor sync for the target platform, records the new web and signed artifact hashes and confirms the actual device preflight. Verify that an unauthorized origin fails. Revoke ingress immediately if another peer can reach the service.
5. Use an authenticated, scoped StaffService.Invite operator workflow for the synthetic learner. No public provisioning endpoint is supplied. If that operator integration is unavailable, stop before issuance. Deliver the single-use code privately to the authorized tester and use it within 15 minutes. Never paste it into evidence. After ambiguous consumption, check device state and revoke affected credentials before replacement.
6. Verify enrollment, challenge completion, package signature, content hash, H1 denial and practice-only sync. Kill and reopen offline, verify SQLite persistence and profile separation, then interrupt download and sync. Confirm fresh nonces, stable event IDs, no duplicate credit, bounded 429 waits, fresh signed update and revoked-device denial. Preserve only redacted results. These remain native acceptance checks.

## Backup, rollback and exit

Follow [backup and recovery](backend-backup-recovery.md). Before changes freeze DDL, capture a consistent snapshot with triggers and log coordinates, archive logs, preserve the approved policy, immutable objects, release floor, grant mappings and vault key versions separately. Authenticate and encrypt the recovery set. Keep signing keys offline. Record the last sequence, event and credit totals and revocations without learner identifiers.

On failure close ingress and fence writes. Restore into a different clean isolated instance, verify authentication before import, replay logs to the approved point and reconcile counts, receipts, nonce and revocation state. Do not reactivate spent invitations or roll back a trusted release floor. Reapply post-snapshot revocations and invalidate uncertain credentials before access. Verify readiness, duplicate replay, old-token denial and a new synthetic event. Roll back only to a compatible trusted binary and policy. Never use the down migration for recovery. Abort cutover on any discrepancy. Measure actual data loss and recovery time before declaring readiness.

After testing revoke devices and outstanding invitations, close the private route, remove QA access and retire temporary secrets under the approved retention plan. Keep the evidence and record any unfinished gates. No deployment, device approval, external backup, domain authorization or release acceptance is implied by this drill.

## Independent local restore and operator handoff

### Decision · keep founder issuance disabled

**No existing authenticated staff session can safely authorize an invitation.** Reuse StaffService for authorization once a verified operator identity is available. Keep the invocation private and separate from the learner service. Do not elevate a V2 cookie, V3 device, local app profile, founder title, Git access, database login or possession of a learner UUID. No founder identity or assignment has been established by this review.

Source review at C 69d375a and B 78d6cea (RC02 frozen at b9b1ef5) found only test and verification tooling differences under backend. No credentials, operational memberships or records were inspected.

| Existing path | What it establishes | Why issuance stays closed |
|---|---|---|
| [V2 learner cookie](../../backend/cmd/api/v2_learner.go) and [schema](../../backend/cmd/api/migrations/002_learners.sql) | v2Learner resolves a token digest to a numeric learner ID or automatically creates a learner | No authenticated staff subject, institutional binding or mapping to a V3 principal |
| [V2 command dispatcher](../../backend/cmd/api/v2_cli.go) | Migration, content and narration operations | Database access conveys no verified staff session |
| [V3 routes](../../backend/internal/v3/handler.go) and [identity](../../backend/internal/v3/identity.go) | An invitation starts learner enrollment. Device proof and tokens authorize learner operations | No staff login, staff session exchange or administrative caller |
| [V3 staff scope](../../backend/internal/v3/staff.go) and [schema](../../backend/internal/v3/migrations/001_backend.sql) | A nonzero 16-byte principal must match staff and learner institution. Educators also need an assignment | The caller supplies the already verified principal. No implemented issuer/subject binding authenticates that caller. The [direct helper](../../backend/internal/v3/provisioning.go) assumes trusted provisioning |

### Minimum private workflow before issuance

1. The owner identifies the approved operator identity authority, its verification interface, the named operator, test institution, synthetic learner and private delivery channel. An authorized administrator independently confirms the mapping and its revocation process. Never put identity evidence or invitation values in Git.
2. Prefer a scoped educator for this one learner. Require a preexisting active binding from an immutable verified subject in the approved authority to exactly one v3_staff principal, matching v3_membership and explicit v3_assignments. Keep a separately authorized same-institution administrator available for revocation. Provision the synthetic course grant independently. Issuing a code must never create a role, membership, assignment or course grant.
3. A private operator process must verify the current session with the authority, including intended service, freshness and revocation, and resolve the principal server-side on each action. Reject missing, ambiguous, stale or unavailable identity evidence. Accept no asserted principal, role or institution from the client. Limit the target to the approved synthetic learner. Use one shared rate-limited StaffService and scoped operator DB credentials. Only StaffService.Invite may perform issuance. No public route, raw SQL shortcut or new authentication scheme.
4. Deliver the one-time code privately to the authorized tester. Record only a restricted audit reference, time, action and outcome. No tokens, codes, request bodies or raw identities in operational logs. After ambiguous delivery check consumption and device state before replacement. A fresh code does not invalidate an earlier unconsumed code. Wait for expiry or verify invalidation before reissuing.

**Acceptance checklist for the future integration** (pending, synthetic fixtures only)

- [ ] A verified assigned educator can issue for the approved same-institution learner. An authorized same-institution administrator can revoke. The approved course grant remains unchanged.
- [ ] Reject unauthenticated, expired, revoked, wrong-authority and wrong-service sessions, forged claims, missing or ambiguous bindings and lookup failures before issuance.
- [ ] Reject non-members, cross-institution targets, unassigned educators, removed assignments and educator revocation attempts. Assert no invitation, grant or device changes on denial.
- [ ] Enforce rate limits and single consumption under concurrent requests. Reject an expired code at the 15-minute boundary and ordinary replay. Preserve the existing bounded device-key recovery contract.
- [ ] Confirm private delivery, audit redaction, no public administrative route and no operator action after access withdrawal. Verify the actual authorized device separately.

TestStaffScope and TestIndependentRecovery exercise authorization with supplied synthetic principals. Neither authenticates a human. Stop before founder issuance until the binding and private caller are independently verified.

### Disposable supervised rehearsal

From the backend worktree root with TCP 8393 free, local Go, Python 3, OpenSSL and MySQL tools on PATH, run

```sh
GOMAXPROCS=2 nice -n 18 sh backend/cmd/v3/recovery-drill.sh
```

The wrapper takes no target configuration. It creates two fresh data directories and different server UUIDs under a private temporary output directory. Each server bootstraps socket-only, sets its own random administrator password, then binds only 127.0.0.1 on an ephemeral port requiring secure transport. Administration uses local sockets and ignores login paths. Only the source is migrated. The test verifies an empty target, separate runtime passwords, table-scoped service grants, a separate synthetic staff role and a newly generated signed package. The staff principal is synthetic and injected by the test. No operator sign-in occurs.

On macOS the unmodified go build binary exited 1 with the untrusted fixture CA. That status alone is not a diagnosis. The successful run uses a supervised compiled Go test child calling the same main with an ephemeral CA scoped to that child via x509.SetFallbackRoots. It verifies database TLS and serves the normal HTTPS listener on 127.0.0.1:8393. The client verifies its chain and IP SAN. No system trust change, TLS bypass or persistent supervisor installation occurs. Successful stock binary startup under real trusted DNS and deployed supervision remains unverified.

The source child receives SIGTERM before capture. The drill seals a consistent SQL dump, policy and object in one in-memory AES-GCM envelope bound to the source UUID. Tampering must fail authentication before import. The target imports the authenticated dump, rechecks policy and blob SHA-256, provisions a fresh runtime identity and starts a new child. The cursor key stays in the parent process. The restored service must reject a consumed invitation, revoked device and reused signed nonce. It must return the identical changes page including cursor, serve the expected blob, identify the old event as a duplicate, accept the next event and retain the event immutability trigger. The wrapper shuts down both databases and removes their private directories.

Final local evidence in output/local/independent-final.log on macOS with Go 1.27.5 and MySQL 26.7.0 recorded 358.150 ms from authenticated open through readiness and 388.840 ms through reconciliation. One restored event became two after the new write, with sequence 2, one credit and one revoked device. The unknown staff principal was denied. Both instance directories were removed and port 8393 was free after exit. The separate TestDeviceService regression passed in output/local/device-regression.log. No same-instance restore was required.

This is a small same-host snapshot with a preinitialized target. Timing excludes provisioning, source shutdown, backup creation, remote transfer, vault recovery and traffic cutover. It does not establish RTO, RPO, point-in-time log recovery, post-snapshot revocation reconciliation, native acceptance or public readiness. H1 and release gates are unchanged.

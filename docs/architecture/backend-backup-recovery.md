# V3 backup and recovery runbook

Proposed objectives are an RTO of four hours and an infrastructure RPO of five minutes. These are targets pending timed drills. A five-minute log archive interval alone cannot guarantee zero acknowledged loss. Require durable independent commit replication or equivalent verified evidence for that release gate. Preserve on-device pending work during outages.

## Protect the recovery set

1. Assign an independent backup identity restricted to V3. Isolate environments, accounts, network and keys. Take a nightly consistent InnoDB snapshot with schema, triggers and log position while DDL is frozen. Continuously archive binary logs off-host. Alert on gaps, failed snapshots, failed validation and key expiry.
2. Include learners, grants, invitation and device state, replay data, practice versions, events, sequence counters, credits and all migration metadata. Capture immutable resource objects by digest, full and delta manifests, signatures, review records, rights, withdrawal history, active revision floors and trusted public-key configuration. Bind these to the DB snapshot, application digest, schema version and sanitized deployment configuration in an authenticated inventory.
3. Encrypt in transit and at rest with independently managed keys and authenticated encryption. Keep recoverable secret versions in a separately controlled vault with dual approval. Keep release private keys offline and outside application backups. Disable public reads, isolate deletion permissions, retain a protected off-site copy and audit restores. Never include classroom data in a rehearsal.
4. Proposed rolling window is 35 days for daily snapshots and matching logs, subject to institutional approval. This window does not limit historical event retention inside each snapshot. Preserve version and deduplication coverage for all supported restores and at least 365 days after withdrawal. Keep unlicensed content inaccessible. Alert on approaching rights expiry.

## Restore into isolation

1. Fence writes and preserve the failed state. Select the last verified clean point and validate inventory authenticity, decryption, checksums, log continuity and schema compatibility. Never restore over a live database. Use a new private instance with matching engine settings and no mobile traffic.
2. Recover the snapshot and replay logs in order to the selected point. Verify constraints, triggers, counts and per-learner sequence maxima. Compare receipt digests, original answers, historical grades and distinct credits against a trusted checkpoint. Reject missing or altered versions.
3. Reconcile newer revocations, consumed invitations, credential rotations, erasures, entitlements and withdrawals from an independently protected ledger. Where continuity cannot be proven, invalidate all restored credentials and invitations, deny grants pending school reconciliation, rotate cursor keys and force full feed merge. Never let a stale backup reactivate credentials. Hold service closed if acknowledged events are missing.
4. Verify pinned keys, revision floors, rights, every blob hash and full-package fallback. Test duplicate submission after restore, conflict handling, next sequence allocation and cross-learner denial. Recheck withheld content and revoked devices. Obtain two-person acceptance before switching traffic. Keep the old instance fenced. On failure abort cutover, preserve evidence and repeat from a verified point.
5. Record recovery time, log lag, comparison results, unresolved loss and approvals. Rehearse monthly and after schema or key changes, including missing keys, corrupted archives and interrupted replay. Destroy rehearsal copies under the approved retention policy.

## Evidence boundary

See the [hardening report](backend-hardening-report.md) for executed checks. An isolated SQL round trip covers only the synthetic rows and assertions actually tested. Encrypted off-site recovery, vault access, log replay, restore suppression, package recovery and timed failover require independent evidence before acceptance. The destructive down migration is exclusively for disposable test fixtures.

## Synthetic drill, 15 December

TestOfflineRestore encrypted a 1,627,017-byte mysqldump in memory with AES-256-GCM and an ephemeral random key. A modified ciphertext failed authentication. The authenticated dump rebuilt the isolated schema on the same disposable instance. The test verified all 3,600 rows by count, replayed one historical receipt, checked practice deletion protection, graded the next event and confirmed one credit and sequence 3,601. The 6.92-second test includes data generation. No persistent encryption keys, production secrets, production backups or remote storage were used. An independently restored instance and full reconciliation remain separate gates.

# EMA V3 practice service threat model

Review date 14 December 2026. Scope is the V3 HTTP boundary, trusted provisioning, practice database and release loader. V2, mobile storage and classroom records are separate trust domains. This review assumes a hostile client, an unreliable network, possible device theft and fallible publishers. A compromised database operator or release signer exceeds the guarantees of request authentication.

| Boundary | Asset and failure | Required control and verification |
|---|---|---|
| School to device | An intercepted invitation enrolls the wrong person. | Verify recipient through a separate channel. Deliver once in private. Check expiry and consumption under a row lock. Revoke a disputed binding before reissue. |
| Device to TLS service | Stolen bearer, stale request, substituted device or submitted score | Verify the registered key, exact signed request and unique nonce. Rotate credentials under device lock. Test across two learner identities. Deny plaintext even behind a proxy. |
| Service to MySQL | Duplicate credits, out-of-order visibility or answer disclosure | Use bound SQL, composite learner keys, locked sequence allocation, immutable practice versions and atomic receipts. Reject unknown versions for manual review. Restrict runtime DDL and privilege grants. |
| Offline to online | Altered clock, forged marks or interrupted write | Client progress stays provisional. Grade public practice from historical server definitions. Reconcile by event UUID, quarantine conflicts locally, preserve original answers and never promote practice to official results. |
| Publisher to storage to device | Wrong asset, stale revision, exposed protected answers or unlicensed audio | Require independent review, inventory, rights horizon, pinned keys and monotonic revisions. Verify byte counts and hashes before activation. Treat even signed content as untrusted input. |
| Shared network to finite workers | Reconnect burst or automated exhaustion | Bound requests, reads, active handlers, DB connections and downloads. Test school NAT fairness. Apply aggregate limits across replicas and jitter client retries. |
| Operators to logs and backups | Child records copied into telemetry or old grants revived | Restrict export, omit identifiers and bodies, encrypt snapshots, rehearse restoration with post-snapshot revocation reconciliation. |

## Deny-by-default release boundary

Only learners have public operations. An active learner may pull their own historical feed, submit practice within current grants, retrieve entitled content and revoke the current device. Removing a course grant does not erase historical submissions. Pending devices require the enrollment binding and have no learner data access. Never route a public request to a helper that accepts an unverified learner ID.

No educator, institution or platform authority derives from learner authentication. Until a separate privileged workflow exists, deny staff HTTP operations. Before delegated provisioning, require a verified staff principal and a server-owned assignment for educators, a matching institution for institution administrators, and separate hardware-backed authentication with time-limited, audited elevation for platform operations. Require independent approval for cross-institution exceptions. Test staff reassignment, wrong institution, retired accounts and attempts to inject roles. No standing platform access to student answers.

## Incident response

Disable affected enrollment or publication first. Preserve minimal access-controlled evidence. Revoke suspect device bindings, require identity re-verification and retain unsent practice for reconciliation. On signer compromise withdraw releases, remove the compromised key from all trust stores and republish reviewed inventories under a new pinned key at a higher revision. Offline clients require a trusted update on reconnection. Escalate possible child-data exposure to the safeguarding and privacy leads immediately for jurisdiction-specific review. Verify containment on all replicas and restored copies before reopening.

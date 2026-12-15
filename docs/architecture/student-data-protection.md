# Student data protection review

This is an engineering inventory and proposed operating procedure. Production use with identifiable children requires institutional and legal approval. No regulatory certification is claimed.

## Inventory and limits

* The school should hold the mapping from learner UUID to student separately. UUIDs, grants, course progress and activity sequences remain linkable personal data. The V3 learner table does not require a name, email, date of birth, address or parent contact.
* Device ID, public key, platform, credential digests, challenge state, expiry, replay records and revocation support authentication. Treat platform and choice fields as potentially sensitive user input even when invalid. Do not send device serial numbers or names.
* Practice history includes event ID, device, original choice, course, revision, unit, form, version, receipt, score and credit. Invalid and unknown-version submissions may also persist. These records support grading, disputes, deduplication and recovery. They cannot authorize an official grade.
* Treat IP addresses at the proxy, database logs, crash dumps, tracing and backups as separate collection surfaces. Disable request capture, query strings, authorization headers, SQL parameter logs and body sampling. Use short-lived request IDs, route templates and aggregate timings. Limit access to audited operators. Proposed operational log cap is 14 days subject to incident holds and local review.

## Before enrollment

The institution must identify the controller, processors, hosting regions, legal basis, applicable school-record and child-privacy rules, guardian authority and any required verified parental consent. Record the decision, notice version and withdrawal channel in school custody. Provide an age-appropriate explanation of offline storage, delayed revocation, exports and rights in supported languages. Obtain review of cross-border transfers, subprocessors, retention, incident deadlines and rights requests for each jurisdiction before launch. No advertising or secondary profiling. Require per-profile encrypted mobile storage and a tested shared-device sign-out procedure.

## Restricted manual workflow

1. Verify the requester and guardian or institutional authority out of band. Bind a case to one school and learner via the school's private mapping. Record authority, purpose, approver, operator, date and outcome in a restricted audit trail. Never put responses or credentials in audit text.
2. For access or export, use a time-limited read-only operator, filter by the verified learner and independently check the output. Include grants, practice history, receipts and plain-language scoring context. Exclude authentication state, device keys, other profiles and grading definitions. Deliver an encrypted export with a separate key channel and expire the temporary copy after receipt.
3. For correction, rectify the school mapping or grant under dual review. Preserve disputed evidence. Record an adjudication linked to the event in the school's case register. There is no backend adjudication endpoint. Never edit immutable answers or silently award official credit.
4. For deletion or withdrawal, suspend issuance, revoke devices, invalidate invitations, remove grants and handle offline copies on reconnection. Reconcile statutory holds and retention with the privacy lead. Revocation and unlinking alone do not guarantee erasure. Immutable triggers prevent ordinary event deletion. A reviewed erasure migration, tested restore suppression ledger and verified replica and backup expiry are release gates where erasure is required. Keep the case open until verified.

## Retention decision

Keep practice definitions, deduplication and original receipts through all supported restores and at least 365 days after withdrawal per the [sync protocol](synchronisation-protocol.md). Retain device references while events depend on them. The current schema does not schedule end-of-life removal. Approve finite school-specific retention before collection. Expired invitations and challenges can be purged only after recovery eligibility ends. Prune nonces only when the corresponding credential can never authenticate again, including after disaster recovery. Preserve revocation and erasure evidence independently of restorable snapshots. Never shorten historical retention to manage disk pressure without an approved migration and recovery test.

## Scoped operator records

V3 staff and membership tables hold opaque staff principal and institution IDs, authority and learner assignments. The school maintains the identity mapping separately. Revoke assignments promptly on transfer and review access periodically. Restrict writes to the privileged provisioning plane. Keep a separate protected audit trail of principal, purpose, action, target reference, decision and timestamp. StaffService enforces scope but does not authenticate an operator or provide this audit trail. Disable delegated operations until both controls are integrated.

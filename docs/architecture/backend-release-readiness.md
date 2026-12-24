# V3 backend release decision · 15 December 2026

**Hold production acceptance.** The backend checkpoint is available for private integration. [Verification](backend-hardening-report.md) covers local synthetic behavior. Target dates remain 24 December for core backend, 26 December for freeze and 31 December for owner acceptance. No target has elapsed. The usage interruption left the 14 December implementation uncommitted until 15 December. External gates have no verified completion dates.

| Gate | Evidence still needed |
|---|---|
| Historical answers, H1 | Curriculum owner must map and retire exposed Grade 1 counting assessments and derivatives, review prior decisions and approve independent replacements. Obtain Support disposition. Do not rely on later removal to restore secrecy. |
| Identity and integration | Integration owner verifies the recovery fixture, protected credentials, TLS origins, retry jitter and interrupted sync on physical devices. Confirm behavior after installation, restart and two device convergence. No merge has occurred. |
| Staff and privacy | School and privacy reviewers approve authority, guardian requirements, retention, deletion and correction workflows. Provision verified staff authentication and audit, restrict platform operations and rehearse compromised-device response. |
| Content | Independent educational and rights review, immutable version ledger, protected signer, rollback and withdrawal rehearsal. Withhold unapproved recordings and official assessment material. |
| Operations | Private staging certificates, database grants, protected secrets, proxy and shared quota tests, monitoring and alerts, sustained larger reconnect tests, dedicated secret scan and rollback drill. Verify release binary uses a patched toolchain. |
| Disaster recovery | Demonstrate encrypted off-site recovery including packages and configuration, log replay, revocations, erasures, point-in-time reconciliation and measured RPO/RTO. |

Next priorities are the historical assessment disposition, [integration handoff](backend-integration-handoff.md) and a separately authorized private staging rehearsal. Preserve the V2 environment and keep deployment disabled until the owner reviews the evidence.

## Backend release checklist · 21 December 2026

**Accept for private integration regression only. Production acceptance remains on hold.** This supersedes the 15 December status. The 24 December core target has not elapsed. No release date is certified.

- [x] Preserve V3 practice and historical grading. Verify credentials after wait, one-shot recovery, replay, authorization, rate limits and bounded probes.
- [x] Verify disposable hold on known Grade 1 counting scope and unchanged historical result and unlock.
- [x] Verify restored encrypted synthetic history, ordered-choice behavior and stale cursor response. Review Stream B through 801fd74.
- [x] Run backend unit, vet, disposable MySQL, race, module verification and vulnerability checks.
- [ ] Owner and Stream A close the [historical exposure](assessment-retirement-register.md), commission private independent replacements and verify deployed holds and affected variants.
- [ ] Stream B reruns integrated recovery, pending reviews, signed update, repeated form and offline interruption journeys on combined code and physical devices.
- [ ] Verify staging TLS, origin allowlists, least privilege, logging and alert delivery, aggregate quotas, controlled secret scanning, package rights and signer rotation.
- [ ] Rehearse off-site recovery, revocation and deletion reconciliation, rollback and incident response. Obtain school, privacy and owner approval.

See [operational evidence](backend-operational-readiness.md), [remediation status](security-remediation-register.md) and [continuation](backend-continuation-checkpoint.md). No independent feature work is scheduled.

# Stream C remediation register · 21 December 2026

Scope is the backend branch and synthetic checks in the [operational report](backend-operational-readiness.md). Severity is the original finding severity. Resolved denotes a tested local correction. Mitigated denotes remaining operational exposure.

| ID | Severity | Status | Evidence and remaining work |
|---|---|---|---|
| H1 | High | Externally blocked | TestCountingHold protects known scope in source. [Retirement register](assessment-retirement-register.md) lists missing inventory, replacements, owner action and Support disposition. |
| H2 | High | Mitigated | TestGuard, TestDelayedWindow and TestHealthIsolation cover limits, older timestamps, bounded probes and overload. Multi-instance quotas, school NAT and ingress tests remain. |
| H3 | High | Resolved | Go 1.27.5 minimum, go mod verify and govulncheck v1.11.0 passed for this checkout. Verify the final release binary separately. |
| M1 | Medium | Resolved | TestDeviceKeyValidation and TestRecovery reject malformed, noncanonical and weak keys at enrollment and check device possession. Reissue incompatible old bindings privately. |
| M2 | Medium | Mitigated | TestRecovery, TestRecoveryFixture and TestRecoveryAfterRestart cover normal retry denial, distinct signed one-shot recovery, competition, expiry, revocation and a pending event after restart. Lost signing keys and lost recovery responses still require re-enrollment. Physical process-kill checks remain with B. |
| M3 | Medium | Mitigated | TestPublishedAsset, TestReviewedDocuments, TestApprovedPCM, TestValidation and TestBackend cover pinned content, denial, ranges, signatures, source matching and fallback. No independent rights decision, trusted release ledger or production immutable mount verified. |
| M4 | Medium | Mitigated | TestOfflineRestore verifies authenticated synthetic restoration and TestRecoveryAfterRestart rejects future cursors. Off-site restore, incident ledger replay, erasures, approved retention and disaster cutover remain. |
| M5 | Medium | Mitigated | TestStaffScope denies unknown staff, wrong institution, unauthorized revocation and unassigned learners. Keep operator service disabled until verified authentication and audited actions are integrated. |
| L1 | Low | Resolved | validRequest rejects duplicate credential fields and ambiguous query inputs. TestAmbiguousSignedRequest, TestGuard and TestTrustedPeer cover repeated fields, malformed queries and forwarded identity ambiguity. Verify proxy normalization in staging. |
| I1 | Informational | Open | Module verification and vulnerability scan pass. Scoped credential-pattern scan found no matches. Complete controlled repository history scanning, deployment inventory and binary provenance review. |
| M6 | Medium | Resolved | Expiry evaluated only before a blocking SQL lookup could survive contention. TestCredentialDeadlineAfterWait checks the exact access, invitation and rotation deadlines. TestRecovery checks expired challenges. |
| M7 | Medium | Resolved | A valid cursor ahead of a restored counter could hide missing work. TestRecoveryAfterRestart verifies 410 above the counter and 200 at the boundary. Rotate cursor keys when history diverges at equal sequence numbers. |

No critical findings recorded. Of three high findings, H1 is externally blocked, H2 is mitigated and H3 is locally resolved. No formal certification. Client-only risks such as inactivity lock, passphrase resilience, native storage, cross-tab recovery and profile rollback remain with Stream B. Their disposition is independent of this backend register.

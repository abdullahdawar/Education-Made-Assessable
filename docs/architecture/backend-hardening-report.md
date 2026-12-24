# Backend checkpoint, 15 December 2026

Branch feature/v3-backend-services. Local and remote started at d1dad53b7d9886e2c46285d9058485abc4f7c2aa. Implementation 27762e81f3d596b2352ef728ea5ac42d44f9ed57 was pushed after resumption. The follow-up includes loopback pilot compatibility, authenticated restore testing and extended measurements. See [release gates](backend-release-readiness.md) for the decision.

## Outcome

* [Audit](backend-security-audit.md) and [threat model](backend-threat-model.md) cover the learner API and private trust boundaries. Cumulative counts are 0 critical, 3 high, 5 medium, 1 low and 1 informational. Historical Grade 1 exposure remains open. Admission controls passed local tests. The patched toolchain cleared the scan.
* TestRecovery exercises one-time replacement on distinct device proofs, competing refreshes and recovery, expiration, nonce retirement, revoked credentials and 181 simulated days. The normal API stays available. Lost signing keys or a second lost response need trusted re-enrollment. Retain original answers and pending work.
* TestStaffScope checks school membership, assignments, authority, negative revocation and throttling. Direct privileged helpers remain private to trusted callers. There is no platform administration API. Operator identity verification and durable audit are external prerequisites.
* TestBackend covers cross-learner rejection, altered requests, replay, transactional rollback, twelve concurrent deliveries, grade history, credit uniqueness, feed ordering and signed publication. Grant checks are cached only within a locked batch. Retain events, deduplication and versions through every supported restore and at least 365 days after withdrawal. No automatic historical pruning. Current nonces persist until credential replacement. Recovery state is at most one digest per device. Abandoned device and expired invitation cleanup still needs an approved retention job.
* [Publishing](backend-content-publishing.md) includes independently reviewed active pins, immutable streaming, synthetic PCM WAV, rights horizon and key rotation. No actual recordings or protected definitions entered the test. Durable external revision control and content approvals remain necessary.
* [Configuration](backend-production-configuration.md) and [deployment](backend-deployment-guide.md) describe the isolated TLS service, structured telemetry, probe endpoints and rollback. Tests covered missing settings, exact origins, proxy handling and sensitive log markers. No public deployment, certificate installation, paid service or classroom access.
* [Restore drill](backend-backup-recovery.md) and [performance report](backend-performance-report.md) record the 3,600-event recovery, query plan and 10/50/100 user waves. Time advances were simulated. Local tests cannot establish real device durability or production capacity.

## Verification record

Darwin amd64, MySQL Community 26.7.0, Go 1.27.5, MySQL driver v1.10.1, edwards25519 v1.2.0. From the worktree root run the following.

```sh
GOMAXPROCS=2 EMA_V3_EXTENDED=1 EMA_V3_LOAD=1 nice -n 15 sh backend/internal/v3/verify.sh
cd backend
go version
go mod verify
GOMAXPROCS=2 nice -n 15 go run golang.org/x/vuln/cmd/govulncheck@v1.11.0 ./...
```

The script creates a new owner-private output/local/v3.XXXXXX directory, initializes socket-only MySQL, verifies the name and data directory before schema changes, applies down/up/up and cleanup, and shuts down that instance. It sets EMA_TEST_DB=0 and EMA_V2_DISPOSABLE_TEST=0. The following commands completed on 15 December.

| Command | Result |
|---|---|
| EMA_V3_TEST=0 go test -count=1 ./... | cmd/api 1.128 s, cmd/v3 1.812 s, internal/v3 0.991 s. DB cases gated to the next run. |
| go vet ./... | Passed without diagnostics |
| EMA_V3_TEST=1 go test -count=1 -v ./internal/v3 | Passed 15.566 s, including embedded origin, migrations, staff, recovery, restore and all three load sizes |
| EMA_V3_TEST=1 go test -race -count=1 ./... | Passed cmd/api 2.152 s, cmd/v3 2.786 s, internal/v3 18.589 s |
| go mod verify and govulncheck | All modules verified. No vulnerabilities found on the patched toolchain. |

Earlier concurrent edits caused incomplete-build errors for Publishing and recovery methods before their files landed. The first complete govulncheck scan on Go 1.27.1 reported 12 standard-library findings. The corrected module minimum and subsequent complete verification supersede those runs. The 14 December no-load regression gated TestReconnectLoad by design. The extended run above exercised it.

A scoped secret check used the following from the root with changes staged. No matching files. This covers selected credential patterns only. Gitleaks was unavailable. Complete a dedicated historical scan in a controlled environment before acceptance.

```sh
git grep --cached -IlE -e 'BEGIN ([A-Z0-9]+ )*PRIVATE KEY|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16}|sk-[a-zA-Z0-9_-]{32,}|://[^ /]+:[^ /]+@' -- backend docs/architecture
git diff --cached --check
```

See [handoff](backend-integration-handoff.md) for integration changes and [privacy review](student-data-protection.md) for required institutional decisions. No mobile, authoring or narration files changed. No production or legal assurance is implied.

## 21 December closure

The [operational report](backend-operational-readiness.md) supersedes the earlier verification summary. Review the [current findings](security-remediation-register.md) and [release checklist](backend-release-readiness.md) before any acceptance decision.

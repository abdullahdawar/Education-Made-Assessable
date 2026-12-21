# Stream C operational verification · 21 December 2026

**Private integration only.** Backend base 90e8752, code checkpoint 0d136ef, integration reference cdd68af. Go 1.27.5 darwin/amd64 and MySQL Community 26.7.0. No service deployment, production credentials, classroom DB, public listener, native SDK changes or sustained load run.

## Reproduce from the registered backend worktree

```sh
GOMAXPROCS=2 EMA_V3_LOAD=0 nice -n 15 sh backend/internal/v3/verify.sh
cd backend
go version
go mod verify
export GOMAXPROCS=1 EMA_V3_TEST=0 EMA_TEST_DB=0 EMA_V2_DISPOSABLE_TEST=0
nice -n 19 go test -count=1 ./...
nice -n 19 go vet ./...
nice -n 19 go test -race -count=1 ./...
nice -n 19 go run golang.org/x/vuln/cmd/govulncheck@v1.11.0 ./...
nice -n 19 go test -race -count=1 -v -run 'Test(AmbiguousSignedRequest|HealthIsolation|Guard|DelayedWindow|TrustedPeer)$' ./cmd/v3 ./internal/v3
```

The wrapper generated a new private directory and socket-only server, verified the server data path and used ema_v3_backend_test. TestCountingHold additionally created dedicated synthetic hold schemas after checking networking was disabled. No classroom flags were enabled. The runner stopped the instance. Logs are local under output/local/closure21.log and closure-final21.log.

| Check | Result |
|---|---|
| Initial unit suite and vet | Passed all three packages, no vet diagnostics |
| Isolated attempt hold | TestCountingHold passed in 0.55 s |
| Disposable V3 integration | 16 top-level passes in 13.004 s including authentication, replay, scope, concurrency, recovery, streaming and restore. TestReconnectLoad explicitly skipped. |
| Database-enabled race run | cmd/api 8.091 s, cmd/v3 6.289 s, internal/v3 25.048 s, passed |
| Final unit and race run after probe and limiter edits | Unit 1.277 / 1.338 / 2.554 s and race 2.565 / 2.929 / 3.009 s in the same package order. Final targeted race tests include duplicate headers and malformed queries. |
| Dependencies | Module checksums verified. govulncheck reported no vulnerabilities. The scoped pattern scan in backend-hardening-report.md returned no matching files. Full history, build pipeline and production secret inventory remain unverified. |
| Encrypted restore | TestOfflineRestore passed in 9.27 s including generation. Authenticated 1,627,032-byte synthetic dump, tamper rejection, 3,600 rows, duplicate receipt, historical regrading, one credit and sequence 3,601 after simulated 181 days. Same disposable instance, ephemeral key. |

## Staging and production requirements

1. Use [configuration](backend-production-configuration.md) and the [deployment guide](backend-deployment-guide.md). Prove verified TLS to the service and MySQL, correct hostname and chain failure, exact browser origins, rejected proxy spoofing, restricted ingress and graceful drain. Do not expose the loopback service or probes publicly. Verify least privilege and segregation of cursor, database and TLS secrets.
2. Liveness depends on the process. Readiness checks nine tables with a two-second timeout. One HTTP readiness probe per process may query SQL at a time. Concurrent probes get 503. Both responses are non-cacheable. Check pool occupancy, waits, error rates, p95/p99 latency, replay/429 counts and startup failures via a private log collector. Test alert delivery and redaction. No operator collector or distributed quota system was exercised.
3. Validate file permissions, immutable versions, independent review, exact resource hashes, rights runway and withdrawal with [publishing controls](backend-content-publishing.md). Rehearse offline signing key rotation with client pin adoption before activation. On compromise withdraw content and remove affected pins on both sides.
4. Follow [backup recovery](backend-backup-recovery.md). Rehearse off-site vault retrieval, secondary-instance restore, binary log replay, asset recovery, disposition of post-snapshot revocations and erasures, and timed rollback. If credential continuity is uncertain invalidate restored credentials and invitations. Fence writes until acknowledged records reconcile. The proposed RPO and RTO remain unverified.
5. Keep versions, event identities and receipts through supported restores and at least 365 days after withdrawal. Rotation clears old nonces. One spent digest per device can authorize recovery for at most five minutes. Logical expiry does not imply physical erasure. Obtain retention approval for dormant devices, expired invitations, backups and operational logs before enabling cleanup. No destructive retention task was run.
6. On dedicated hardware verify reconnect bursts, school NAT fairness, proxy quotas, replica limits, disk streaming, resource pressure and interruption. Reuse the prior [local performance report](backend-performance-report.md) only for comparison. No capacity or production assurance follows from these tests.

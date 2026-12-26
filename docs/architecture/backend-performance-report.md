# Reconnect performance, 14 December 2026

From the backend worktree root on macOS amd64, Go 1.27.5, MySQL Community 26.7.0, run `GOMAXPROCS=2 EMA_V3_LOAD=1 /usr/bin/time -l sh backend/internal/v3/verify.sh`. TestReconnectLoad uses a fresh socket-only database and loopback HTTPS. One concurrent wave per size, with setup excluded, advances synthetic time by 180 days. Each learner rotates, sends ten new practice events, pulls changes, gets a manifest and downloads a 21-byte in-memory lesson. Network admission for setup is raised to 300/minute. Durations include local signing, client work and response parsing where applicable. Nearest-rank percentiles combine all five operations. These are short local measurements before the final proxy and telemetry edits.

| Learners | Requests | Unexpected outcomes | Requests/s | Median ms | P95 ms | P99 ms | Events/s | Blob B/s |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 50 | 0 | 890.1 | 5.26 | 24.83 | 25.11 | 1780.3 | 3738.6 |
| 50 | 250 | 0 | 836.4 | 30.94 | 168.57 | 219.39 | 1672.7 | 3512.7 |

With 16 pool slots, cumulative waits including setup were 0 and 207 respectively, totaling 0 and 5.017 seconds. Both ended with two idle and zero in use. These waits are pool contention. Row-lock timing was not isolated. The whole verification command including builds and race tests used 79.73 s elapsed, 95.33 s user, 27.80 s system (~154% of one CPU), maximum RSS 265,170,944 bytes. Per-wave process CPU and RSS remain unmeasured. The 16 logical CPU host showed load averages up to 18.81 with no thermal warning observed. Deferred 100, 500 and 1,000 to a dedicated runner to avoid interrupting narration. No production capacity estimate follows.

TestOfflineRestore inserted 3,600 events for one learner in 36 transactions after a simulated 181 days. EXPLAIN FORMAT=TREE for the last 100 rows after sequence 3500 used an index range scan on (learner,seq) with limit 101 and no sort. Event lookup uses the composite primary key. No evidence justified another index. One grant check per course per batch now replaces repeated locking reads. Per-event definition and event lookups and writes remain linear in batch size. Keep the learner lock for commit order and device lock for revocation. TestBackend exercises two devices racing twelve deliveries. Retry rolled-back transient failures with fresh proof and unchanged event IDs. Measure hot-learner lock waits, deadlocks, slow clients and large disk downloads separately. See [stream verification measurements](backend-content-publishing.md).

## 15 December extension

With load averages near 8 on 16 logical CPUs and no thermal warning, a low-priority follow-up added 100 users. Run `GOMAXPROCS=2 EMA_V3_EXTENDED=1 EMA_V3_LOAD=1 nice -n 15 sh backend/internal/v3/verify.sh`. The 100-user test sets handler concurrency to 100 instead of the default 64 and uses the same 16-slot test pool. The following non-race results apply only to that setup.

| Learners | Requests | Unexpected outcomes | Requests/s | Median ms | P95 ms | P99 ms | Events/s | Blob B/s | Go busy CPU seconds estimate | End heap bytes | Pool waits |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 50 | 0 | 510.8 | 4.77 | 56.83 | 60.09 | 1021.6 | 2145.4 | 0.239 | 2761800 | 0 |
| 50 | 250 | 0 | 697.5 | 37.35 | 197.52 | 253.38 | 1395.1 | 2929.7 | 0.580 | 7245096 | 205 |
| 100 | 500 | 0 | 519.7 | 113.01 | 460.50 | 647.98 | 1039.4 | 2182.8 | 1.772 | 8198912 | 469 |

All three waves showed zero increase in Innodb_row_lock_waits. Each simulated learner had a distinct account. Aggregate pool wait at 100 reached 48.075 seconds across concurrent workers. Investigate pool contention and query round trips before raising admission limits. CPU estimates subtract runtime idle from total scheduler CPU classes and include client work. Short sampling windows and scheduler accounting make them unsuitable for host utilization claims. End heap is a point sample. Reserve 500 and 1,000 for dedicated isolated capacity with production admission settings and explicit backoff testing.

## 26 December · paced smoke and staging protocol

From the backend worktree root, run `GOMAXPROCS=2 EMA_V3_PACED_USERS=3 nice -n 18 sh backend/internal/v3/verify.sh`. Setting this variable selects only the smoke test (2–10 users). Unset it for normal verification. The wrapper creates a private socket-only MySQL instance and stops it on exit. The test uses loopback TLS, default admission limits, 24 open and 8 idle DB connections, an advancing clock and signed 256 KiB synthetic text. Three concurrent waves have one second of rest between waves. Each user rotates credentials, submits one fresh practice event, pulls changes, fetches a manifest and checks the blob digest each wave. Unexpected HTTP results fail the test, which stops after a failed wave or a 90-second timeout.

Three users passed 45 measured requests in 2.051 s, nine per route at 4.39 requests/s each including pacing. Observed p95 in milliseconds was 10.35 refresh, 7.14 sync, 1.56 changes, 2.72 manifest and 4.34 blob. No pool waits or unexpected responses. Receipts and persisted sequences matched. Separate guard simulations produced one expected 429 each after 60 login and 120 refresh admissions from one IP, then accepted retries after 50 simulated seconds. These are guard checks only. Nine observations make p95 the sample maximum. No sustained capacity conclusion.

### Private staging prerequisites and stop rules

Keep the local ceiling. Before a separate staging driver is enabled, require an allowlisted private endpoint with verified TLS, isolated disposable tenant and database, synthetic accounts only, resource monitoring and a tested stop switch. Match deployed proxy IP handling, quotas, default 64 handler slots, DB pool and storage. Do not point the local fixture at staging.

Run 100, 200 then 300 distinct learners, three repetitions each after warmup, ten minutes per repetition. Stagger starts, sync every 30 seconds with jitter, preserve cursors, rotate at session expiry and test reconnect separately. Mix cached manifests and cold 256 KiB and 2 MiB synthetic resources. Compare distributed IPs with one shared school IP including login. Honor Retry-After with jitter and bounded retries. Track expected 429 counts, retry delay and eventual completion separately. Record each route's attempts, errors, throughput, p50/p95/p99, DB wait deltas, peak connections, row locks, CPU and memory. Stop immediately for auth, digest, duplicate credit or sequence violations or resource exhaustion. Block escalation at 1% unexpected errors or ordinary API p95 of 500 ms or higher. Require successful recovery from throttling.

### Separate local staged scenario · 26 December

From the backend worktree root, use `GOMAXPROCS=2 EMA_V3_SUSTAINED_USERS=100 EMA_V3_SUSTAINED_ROUNDS=3 nice -n 18 sh backend/internal/v3/verify.sh`. Unset both variables after use if exported. This selects only TestSustainedLocal with an 18-minute timeout. It accepts a single stage (100, 200 or 300), 3–22 rounds, no remote endpoint and no concurrent smoke selection. The 2–10 user smoke limit is unchanged. Recheck headroom and prior stage results before any larger run. Use a dedicated machine for longer or larger runs.

The disposable MySQL wrapper and in-process loopback TLS server use the learner handler, a 24/8 connection pool and default quotas and handler slots. One shared IP starts a login every 100 ms. The advancing fixture clock starts 40 seconds into a minute so this measures a specific quota boundary. Only login and refresh retry 429, at most five retries with Retry-After plus deterministic per-user jitter. Errors or integrity failures cancel the phase. Reported successful request latencies exclude backoff. Throughput uses full phase wall time. Wait and backoff sums overlap between learners. CPU and Darwin peak RSS (bytes) cover the Go test process including client and server, excluding MySQL. RSS is a process high-water mark, not a phase delta.

After all enrollments, spread practice starts over 20 seconds. One third rotate immediately. Each round syncs one learner-specific signed event and reads back its persisted event and receipt via the previous learner-bound cursor. Check the final sequence per learner. Fetch a manifest every third round and a disk-backed 2 MiB signed-package PCM silence sample every tenth round with learner-dependent offsets. Verify the downloaded digest. Think time between rounds is 29–31 seconds. This exercises positive isolation checks, not adversarial cross-account access. It does not model a reverse proxy, real devices, competing workloads, production TLS termination, WAN latency or production storage.

First short local run (output/local/sustained100.log) passed in 105.06 seconds. Enrollment took 23.795 seconds with 40 expected login throttles and 563.66 aggregate seconds of scheduled backoff. All 100 enrolled. Practice took 80.844 seconds. Across both phases 1,064 requests succeeded with zero unexpected failures or pool waits. All 300 event readbacks and final sequences passed. The 30 downloads totaled 60 MiB. Go CPU time was 0.740 s during enrollment and 2.574 s during practice. Peak RSS reached 25,935,872 bytes.

| Route | Successes | Success/s | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|---:|
| Login | 100 | 4.20 | 4.84 | 6.10 | 11.07 |
| Register | 100 | 4.20 | 1.75 | 3.18 | 3.34 |
| Verify | 100 | 4.20 | 2.08 | 3.81 | 4.13 |
| Rotate | 34 | 0.42 | 3.84 | 6.24 | 6.49 |
| Sync | 300 | 3.71 | 5.48 | 9.16 | 11.18 |
| Changes | 300 | 3.71 | 2.01 | 5.73 | 6.99 |
| Manifest | 100 | 1.24 | 1.63 | 3.16 | 4.55 |
| WAV | 30 | 0.37 | 6.89 | 13.84 | 15.34 |

The next gate is repeated ten-minute 100-learner testing under production-equivalent private conditions including actual client backoff and database monitoring. The 200 and 300 paths remain unexecuted. No production capacity claim follows from this short run.

### 26 December · 100 learners over ten minutes, local only

Run the staged command above with EMA_V3_SUSTAINED_ROUNDS=22. The former 20-round ceiling allowed only 19 pauses. Each learner now completes 21 pauses totaling 630 seconds plus requests. With database access disabled, 23 was rejected and 22 reached the socket opt-in guard. No quota or service changes. Local evidence under output/local/tenmin.0pumEl includes run.log, host.log and samples.log.

One run passed in 674.27 s with 23.799 s enrollment and 650.046 s practice. The 100 accounts completed 5,688 successful requests and recovered from 40 additional expected login throttles (563.66 s combined scheduled backoff). Zero unexpected errors or pool waits. Each learner reached sequence 22. All 2,200 learner-specific event and receipt readbacks and 220 WAV digests (440 MiB) matched.

| Route | Successes | Success/s | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|---:|
| Login | 100 | 4.20 | 3.78 | 6.16 | 7.27 |
| Register | 100 | 4.20 | 1.54 | 3.00 | 3.15 |
| Verify | 100 | 4.20 | 2.03 | 4.01 | 4.55 |
| Rotate | 34 | 0.05 | 3.71 | 6.29 | 6.45 |
| Sync | 2,200 | 3.38 | 5.35 | 8.80 | 11.96 |
| Changes | 2,200 | 3.38 | 2.04 | 4.03 | 6.63 |
| Manifest | 734 | 1.13 | 1.64 | 3.11 | 5.15 |
| WAV | 220 | 0.34 | 6.46 | 11.02 | 12.75 |

The Go client and handler shared one process (18.681 CPU seconds combined across phases, 27,242,496 bytes peak RSS). Disposable MySQL separately reached 316,804 KiB sampled RSS and 20.44 CPU seconds by the last process sample including startup. The last SQL sample at 1,994 events showed four maximum connections and zero InnoDB row-lock waits. Monitoring queries used the same disposable socket. CPU speed limit stayed at 100% in 45 samples. Thermal warnings were absent, direct temperature readings unavailable. Server socket and PID file were gone after exit.

This is one paced local observation with about 8.29 successful practice requests/s. Repeat under private production-equivalent conditions before escalation. No larger stage ran.

### 26 December · 200 learners over ten minutes, local only

At 61f9dd8, run `GOMAXPROCS=2 EMA_V3_SUSTAINED_USERS=200 EMA_V3_SUSTAINED_ROUNDS=22 nice -n 18 sh backend/internal/v3/verify.sh`. Local evidence in output/local/pace200.kqVy6K includes run.log, db.log and host.log. One run passed in 794.30 s. Default limits remained active.

Shared-IP enrollment took 143.564 s versus 23.799 s at 100 learners. The 60/minute login limit produced 237 HTTP 429 responses across attempts. All 200 learners enrolled within the retry budget. Scheduled backoff summed to 7,219.008 seconds across clients. The login percentiles below exclude that delay. School-wide startup remains a material risk requiring real client retry validation.

Practice ran 650.125 s at 16.57 successes/s. Across both phases 11,374 requests succeeded with zero unexpected errors and zero pool waits. Each account reached sequence 22. All 4,400 learner-specific persisted events and receipts matched and 440 audio downloads passed digest checks (880 MiB). The local error and latency targets passed.

| Route | Successes | Success/s | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| Login | 200 | 1.39 | 6.19 | 8.06 |
| Register | 200 | 1.39 | 3.24 | 3.39 |
| Verify | 200 | 1.39 | 4.01 | 4.18 |
| Rotate | 67 | 0.10 | 4.95 | 7.82 |
| Sync | 4,400 | 6.77 | 8.10 | 10.38 |
| Changes | 4,400 | 6.77 | 4.93 | 7.20 |
| Manifest | 1,467 | 2.26 | 2.22 | 4.98 |
| WAV | 440 | 0.68 | 14.49 | 17.75 |

The Go client and handler together consumed 33.611 CPU seconds with peak RSS 30,646,272 bytes. Disposable MySQL separately reached 336,080 KiB sampled RSS and 31.55 CPU seconds including startup by the last process sample. SQL monitoring showed four peak connections and zero row-lock waits through the last sample at 4,274 events. All 53 host samples reported full CPU speed and no thermal warnings. Direct temperatures were unavailable. The socket and PID file were gone after exit.

Loopback TLS and paced synthetic accounts do not establish production capacity. Private staging, native client backoff, repeated runs and the 300-user stage remain unverified.

### 26 December · 300 learners over ten minutes, local only

Run `GOMAXPROCS=2 EMA_V3_SUSTAINED_USERS=300 EMA_V3_SUSTAINED_ROUNDS=22 nice -n 18 sh backend/internal/v3/verify.sh`. Evidence under output/local/pace300.Jr1Wwf includes run.log, db.log and host.log. The harness now also retries sync and changes on valid HTTP 429 Retry-After with the same five-retry ceiling, fresh request signatures and unchanged event IDs. TestCapacityPracticeBackoff passed both simulated loopback cases. Production quotas and application code are unchanged.

All 300 learners enrolled over 203.504 seconds. A total of 225 login requests recovered after 495 throttled attempts, with 22,428.026 seconds of scheduled waits summed across clients. From first login attempt through device verification, excluding initial stagger but including retries, individual p50 was 55.284 s, p95 194.956 s, p99 195.769 s and maximum 196.586 s. Shared-school startup is a launch risk. Successful HTTP timings below exclude retries and backoff.

| Route | Successes | Success/s | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| Login | 300 | 1.47 | 5.12 | 14.61 |
| Register | 300 | 1.47 | 2.16 | 5.42 |
| Verify | 300 | 1.47 | 2.48 | 3.37 |
| Rotate | 100 | 0.15 | 4.20 | 9.47 |
| Sync | 6,600 | 10.15 | 6.42 | 16.63 |
| Changes | 6,600 | 10.15 | 2.76 | 5.25 |
| Manifest | 2,200 | 3.38 | 2.22 | 3.33 |
| WAV | 660 | 1.02 | 8.39 | 19.30 |

Practice took 650.167 s at 24.86 successful requests/s. Across both phases 17,060 requests succeeded, with zero unexpected errors or pool waits. All 6,600 learner-specific event and receipt readbacks matched, every final sequence was 22 and all 660 audio digests matched (1,320 MiB). No practice route returned 429. At one cycle per 30 seconds, 300 learners nominally consume all 600 requests per minute for each of sync and changes. Fixed-minute boundaries and partial windows affect this observation. Extra activity or timing variation could trigger throttling.

The Go client and handler shared 47.113 CPU seconds and peak RSS 28,332,032 bytes. Separate disposable MySQL reached 342,840 KiB sampled RSS and 43.46 CPU seconds by the last process sample including startup. SQL samples through 6,465 events showed four peak connections and zero row-lock waits. All 57 host samples reported 100% CPU speed and no thermal warnings. Direct temperatures were unavailable. Socket and PID file removal confirmed shutdown.

One paced local run met the ordinary API latency, unexpected error and exercised integrity criteria. It provides no guarantee of production capacity or native client retry behavior. Repeat in private staging with real client backoff, school network conditions, proxy and deployment storage before release.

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

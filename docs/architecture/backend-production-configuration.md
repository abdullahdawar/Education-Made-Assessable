# V3 configuration reference

Run cmd/v3 as a dedicated unprivileged service. All settings in this table are required. Supply secrets from a restricted runtime secret manager. Keep process inspection, shell history, CI logs and core files private. No application release private key or shared token signing secret is needed. Access and refresh tokens are independent random values stored as digests.

| Environment variable | Value |
|---|---|
| EMA_V3_ENV | development, test, staging or production. The schema name is ema_v3_ followed by the exact environment. The synthetic test runner separately uses ema_v3_backend_test. |
| EMA_V3_DB_ADDRESS | Private DNS name and port, e.g. db.example.org:3306. Require a matching certificate under the system trust roots. |
| EMA_V3_DB_USER, EMA_V3_DB_PASSWORD | Separate non-root identity and secret for each environment. Forbid classroom access at the database and network. |
| EMA_V3_CURSOR_KEY | Independent random 32 bytes encoded in raw URL-safe base64. Preserve across replicas. Rotation invalidates cursors, requiring full feed reconciliation. |
| EMA_V3_CERT, EMA_V3_TLS_KEY | Paths to server certificate chain and restricted TLS private key. Renew under rolling restart. |
| EMA_V3_STORE | Immutable read-only directory of reviewed files named by lowercase SHA-256. |
| EMA_V3_POLICY | Path to protected JSON policy up to 64 MiB. Keep its source under independent revision and change control. |

Policy fields are origins (nonempty exact HTTPS origins or approved capacitor://localhost or http://localhost WebView origins), keys (key ID to standard padded base64 Ed25519 public key), active (course to Approval as in content_store.go), releases (list of manifest and signature byte strings, both standard padded base64). Supply full and optional delta manifests. Review [publishing](backend-content-publishing.md) before preparing policy. The startup loader requires at least one approved course. For emergency withdrawal of the final course, block distribution at ingress and take the service offline if needed.

Optional maxConcurrent defaults to 64 active handlers. Optional limits overrides individual exact Go route patterns with positive integer requests per minute. Defaults per IP or IPv6 /64 follow.

| Pattern | Requests |
|---|---:|
| POST /api/v3/sessions | 60 |
| POST /api/v3/sessions/refresh | 120 |
| POST /api/v3/devices | 120 |
| POST /api/v3/devices/verify | 120 |
| POST /api/v3/devices/revoke | 60 |
| POST /api/v3/sync | 600 |
| GET /api/v3/changes | 600 |
| GET /api/v3/courses/{course}/manifest | 300 |
| GET /api/v3/blobs/{digest} | 1800 |

Per-device and per-learner budgets are one quarter and one half respectively, minimum one. Network limits precede SQL. Authenticated limits follow verification and run before commit. Invalid proofs still consume network budget. A fixed UTC minute shares a bounded 65,536-key map per process. Saturation returns 429 for new keys. Retry-After gives seconds to reset or one second for concurrency pressure. Allow jitter and bounded 100-event batches. Measure school NAT effects before deployment. Apply shared quotas at a single ingress or synchronized upstream limiter before scaling across instances.

The listener binds 127.0.0.1:8393 with TLS 1.2 minimum, 256 connections, 16 KiB header budget, 5 s header, 15 s read, 120 s write and 45 s idle timeouts. SQL operations use a 10 s request context. Database limits are 24 open and eight idle, one minute idle and five minute lifetime. Graceful termination allows 125 seconds. The optional trustLocalProxy flag defaults false. Enable only on a dedicated host where a trusted loopback proxy overwrites X-Real-IP with a single validated source address. Other forwarding headers never establish trust. Require verified TLS to the backend even after edge termination. Preserve signed paths, queries, body bytes, ranges and response headers.

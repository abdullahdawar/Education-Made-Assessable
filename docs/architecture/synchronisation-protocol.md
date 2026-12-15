# Protocol 1 (proposed)
```mermaid
sequenceDiagram
 participant L as Learner
 participant D as Device
 participant G as Go
 L->>D: Submit practice
 D->>D: Insert pending event and derive unlock
 D-->>L: Saved
 D->>G: Push ordered batch after authentication
 G->>G: Validate binding, deduplicate, regrade and commit
 G-->>D: Per-event receipts
 D->>G: Pull after opaque cursor
 D->>D: Commit changes and cursor together
```
Retry timeouts and 429/5xx with exponential jitter capped at 15 minutes. Honor Retry-After. Pause on 401. Same ID and canonical digest returns stored receipt. Different digest means conflict and quarantine. Merge by union, unique credit per form regardless of version. Server controls identity, entitlements and official grade. Preserve disputed local evidence and label provisional progress. Order by server sequence, never client clock. On cursor expiry merge a fresh snapshot while retaining pending work. Retain versions and deduplication through all supported restores, minimum 365 days after withdrawal.

## Pilot implementation
Each profile has a serialized mutation queue. POST batches use stable event IDs and omit local grades. Matching accepted or duplicate responses acknowledge entries. Unknown versions, conflicts and invalid choices remain visible. The feed returns event and receipt together. Commit the cursor with every page, restart after 410 and never replace conflicting local answers. One in-flight sync per open profile, online event retry and persisted exponential jitter include Retry-After. The engine is foreground-only. An invalid credential or revoked grant can require a new invitation or operator intervention. A batch-level denial can delay other pending events.

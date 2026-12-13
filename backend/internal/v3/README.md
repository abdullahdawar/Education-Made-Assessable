# V3 backend integration notes

## Contract review before implementation
- The mobile document reserves 8293 and ema_v3_dev. The backend assignment overrides these with loopback 8393 and ema_v3_backend_test. No change to V2.
- Identity.Register takes a learner ID without a session binding. Sync.Commit lacks the signed request. Distribution.ReadRange lacks representation length. Keep contracts.go intact and implement a request-scoped HTTP boundary with authenticated SQL transactions. Never expose those raw IDs as credentials.
- Enrollment issues tokens before verification. Bind each invitation to one learner and each token pair to one pending key. Only registration and verification work before activation. New devices need fresh invitations. Specify refresh proof and self revocation below.
- Protocol says return stored receipt, API says duplicate. Return duplicate for accepted retries with original score. Keep original accepted receipt in feed. Conflicts never replace it. Persist rejected valid-ID events for quarantine. Unknown versions require reviewed resubmission under a new ID. Malformed identifiers have no durable identity and reject the batch.
- Receipt alone cannot rebuild progression. Include event alongside receipt on pull. Scope form uniqueness by course and unit because mobile repeats a/b. Keep every historical definition and event without pruning. No cursor expiry while history is complete.
- The server cannot sign arbitrary deltas with an offline release key. Supply pre-signed variants and fall back to full. Include the complete target inventory even for deltas so clients fetch only missing hashes.

# Integrated Go JSON API at /api/v3
TLS only. Reject unknown fields, cap body at 256 KiB. Errors {code,retryable}. 400 invalid, 401 expired, 403 wrong device, 409 conflict, 413 oversized, 429 throttled. No V2 cookie fallback.
- POST /sessions {enrollmentCode,devicePublicKey} consumes single-use educator invitation. Return learnerId, short-lived accessToken and rotating refreshToken. POST /sessions/refresh rotates with proof of possession.
- POST /devices {publicKey,platform} authenticated registration returns deviceId and challenge. POST /devices/verify {deviceId,signature} activates binding. Require bearer and signed nonce on sync.
- POST /sync {deviceId,events:[{id,course,revision,unit,form,version,choice}]} up to 100 events. UUID event IDs. Local scores omitted. Return receipts [{id,status,score}] with accepted, duplicate, conflict, unknown_version or invalid. Quarantine unknown versions for recovery.
- GET /changes?after=cursor returns {changes,next,more} scoped by learner. HTTP 410 requires snapshot via GET /changes without cursor.
- GET /courses/{course}/manifest?base=digest returns signed full or delta manifest, ETag and 304 support. GET /blobs/{sha256} requires entitlement and supports Range.

## Integration overrides · backend 90e8752
Use backend-integration-handoff.md and ../../backend/internal/v3/README.md for exact bytes and credentials. All active device calls, including GET, carry Authorization, X-Nonce and X-Proof. The pending device only registers and verifies. POST /devices/revoke accepts the bound deviceId. The client sends ordinary enrollment or refresh first. After an ambiguous response it retries the original exchange. Only a denied retry enables the distinct AUTH-01 recoveryProof. Keep the same key and credential. Never include proof and recoveryProof together. Save the complete rotated pair in one profile transaction. X-Request-ID is safe for diagnostics. Observe Retry-After on throttled sync.

GET /changes entries include event and receipt. A UUID conflict is quarantined locally. Outbox acknowledgments require accepted or duplicate. The client accepts a full response to a delta request when the service does not recognize the base. Read X-Manifest-Signature and X-Full-Digest before requesting bounded byte ranges. Native environments require a configured HTTPS origin and an approved origin allowlist.

# Integrated Go JSON API at /api/v3
TLS only. Reject unknown fields, cap body at 256 KiB. Errors {code,retryable}. 400 invalid, 401 expired, 403 wrong device, 409 conflict, 413 oversized, 429 throttled. No V2 cookie fallback.
- POST /sessions {enrollmentCode,devicePublicKey} consumes single-use educator invitation. Return learnerId, short-lived accessToken and rotating refreshToken. POST /sessions/refresh rotates with proof of possession.

## Stream C closure · 21 December 2026

The integrated contract is defined by backend-integration-handoff.md and backend/internal/v3/README.md. AUTH-01 still requires a separate recovery proof. Expiry is rechecked after locking. A signed cursor ahead of the restored learner counter returns 410. Merge from the beginning with pending work preserved.

Stream B cdd68af represents an ordered response as a single canonical choice string of zero-based decimal tile indices joined by a dot. For example, 1.0.1 preserves order and repetition. Provision every allowed complete sequence as an option of its exact public practice revision and version. Bound by four picks and 256 combinations. An out-of-set string receives an invalid receipt and no credit. The server accepts the stored string without coercion and grades only against the immutable historical definition. Existing scalar choices and receipt formats are unchanged. New arrays, partial responses and client scores are unsupported. Never flatten free text or drawings into choices. Keep subjective work pending review outside this practice endpoint. There is no agreed subjective submission contract. Official assessments and private marking schemes are excluded.

The integration candidate adds optional application/pdf and image/svg+xml resources using existing file fields and blob requests. Stream C adopts the integration loader with independent per-path ReviewedFiles digest approval. Require a separate student-only review before any release. No new database columns or public routes.

The legacy V2 attempt start path denies new starts for Grade 1 Mathematics position 1 or a counting unit alias under the historical hold. Existing records, V3 practice, grades and progression remain separate.

## Device, practice and distribution routes

- POST /devices {publicKey,platform} authenticated registration returns deviceId and challenge. POST /devices/verify {deviceId,signature} activates binding. Require bearer and signed nonce on sync.
- POST /sync {deviceId,events:[{id,course,revision,unit,form,version,choice}]} up to 100 events. UUID event IDs. Local scores omitted. Return receipts [{id,status,score}] with accepted, duplicate, conflict, unknown_version or invalid. Quarantine unknown versions for recovery.
- GET /changes?after=cursor returns {changes,next,more} scoped by learner. HTTP 410 requires snapshot via GET /changes without cursor.
- GET /courses/{course}/manifest?base=digest returns signed full or delta manifest, ETag and 304 support. GET /blobs/{sha256} requires entitlement and supports Range.

## Integration overrides · backend 90e8752
Use backend-integration-handoff.md and ../../backend/internal/v3/README.md for exact bytes and credentials. All active device calls, including GET, carry Authorization, X-Nonce and X-Proof. The pending device only registers and verifies. POST /devices/revoke accepts the bound deviceId. The client sends ordinary enrollment or refresh first. After an ambiguous response it retries the original exchange. Only a denied retry enables the distinct AUTH-01 recoveryProof. Keep the same key and credential. Never include proof and recoveryProof together. Save the complete rotated pair in one profile transaction. X-Request-ID is safe for diagnostics. Observe Retry-After on throttled sync.

GET /changes entries include event and receipt. A UUID conflict is quarantined locally. Outbox acknowledgments require accepted or duplicate. The client accepts a full response to a delta request when the service does not recognize the base. Read X-Manifest-Signature and X-Full-Digest before requesting bounded byte ranges. Native environments require a configured HTTPS origin and an approved origin allowlist.

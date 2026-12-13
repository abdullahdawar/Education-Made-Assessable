# Proposed Go JSON API at /api/v3
TLS only. Reject unknown fields, cap body at 256 KiB. Errors {code,retryable}. 400 invalid, 401 expired, 403 wrong device, 409 conflict, 413 oversized, 429 throttled. No V2 cookie fallback.
- POST /sessions {enrollmentCode,devicePublicKey} consumes single-use educator invitation. Return learnerId, short-lived accessToken and rotating refreshToken. POST /sessions/refresh rotates with proof of possession.
- POST /devices {publicKey,platform} authenticated registration returns deviceId and challenge. POST /devices/verify {deviceId,signature} activates binding. Require bearer and signed nonce on sync.
- POST /sync {deviceId,events:[{id,course,revision,unit,form,version,choice}]} up to 100 events. UUID event IDs. Local scores omitted. Return receipts [{id,status,score}] with accepted, duplicate, conflict, unknown_version or invalid. Quarantine unknown versions for recovery.
- GET /changes?after=cursor returns {changes,next,more} scoped by learner. HTTP 410 requires snapshot via GET /changes without cursor.
- GET /courses/{course}/manifest?base=digest returns signed full or delta manifest, ETag and 304 support. GET /blobs/{sha256} requires entitlement and supports Range.

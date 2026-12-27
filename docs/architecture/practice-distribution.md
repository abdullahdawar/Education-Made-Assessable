# Private EMA3 and EMA4 transport · C to B

B source 1bb52dec769cf0c5913b7c5187711ee56430fa56, mobile/src/localPractice.ts, packages.ts, preview.ts and tools/frame-media.mjs. A review cf7178df6ebf2dc5a7b20eccb8ce4aeec9bf8972 supplies inventory only. **No course, recording, key or release approval ships here.** The service has no learner database, invitations, account, credit, upload or staff routes. The pinned app still imports files only.

## Decisions before enabling a device

- Owner names the private test host, DNS name, authorized device route, certificate issuer already trusted on device, and signer custodian. Keep the service at 127.0.0.1:8494. Permit only the authorized device via private ingress with verified TLS on both hops. No public listener, redirects, transparent compression, request logging of personal data or unverified proxy. CORS is not access control. Confirm actual WebView Origin before enabling it.
- Use an independently held practice Ed25519 signer, distinct from institutional VITE_EMA_PIN. Only its raw 32-byte public key in unpadded base64url reaches EMA_PRACTICE_PIN and B's VITE_EMA_PRACTICE_PIN. Build VITE_EMA_PRACTICE_MANIFESTS from the independently approved comma-separated lowercase SHA-256 list of exact decoded manifest bytes. Never learn pins or authorize new digests from the catalog.
- Require independent preverification of the exact final artifact with B's importer, original and derivative review, rights dates, page and locale associations, human speaker verification and an exclusion check including H1. Only authorized Bella/Adam English or OmniVoice Peshawari Pashto narration is eligible. No generic replacements. Missing clearance means withhold the package. The service checks signed structure and byte identity. It cannot identify voices or certify content, renderability or rights. An approval reference must resolve to an actual protected ledger decision for the exact course, revision, transport digest, byte length, manifest digest and signer.
- Pin one complete revision per course. Never downgrade a release. Keep the independently approved directory immutable and separate from signers and uploaders. Run as a read-only unprivileged service. To withdraw, deny the route at ingress immediately, stop the old process, replace policy and restart. A running process serves its verified memory snapshot and never follows disk edits. Withdrawal cannot recall copies already offline.

## Configuration

From backend build ./cmd/practice. Inject EMA_PRACTICE_DIR, EMA_PRACTICE_PIN, EMA_PRACTICE_CERT (chain) and EMA_PRACTICE_TLS_KEY (private path outside the store) via supervisor. No other service or institutional secrets are needed. TLS 1.2 minimum. Place only policy.json and files named by lowercase transport SHA-256 plus .ema under the directory. No path from a request ever reaches disk.

Policy shape below is intentionally invalid until populated with reviewed values. The origins list accepts only exact capacitor://localhost and https://localhost. Omit unneeded origins. Native requests without Origin depend on device-restricted ingress.

```json
{"origins":["capacitor://localhost"],"packages":[
  {"course":"g2-science","revision":0,"bytes":0,"sha256":"FULL_FILE_HEX",
   "manifestSha256":"RAW_MANIFEST_HEX","expires":0,"review":"LEDGER_REFERENCE"}
]}
```

Use positive revision and exact transport length. Set expires to the earliest signed rights expiry or an earlier conservative date, in Unix seconds. Admission requires more than 180 days remaining. Entries disappear at that threshold even without restart. Any invalid entry, absent approval or empty policy prevents startup. Policy 64 KiB maximum, 36 distinct courses, 256 MiB aggregate verified snapshot, 66 MiB per transport. Budget additional startup memory. EMA3 contains magic, big-endian uint32 envelope length, UTF-8 JSON with base64url manifest, signature and course, then contiguous assets. The service verifies Ed25519 over exact manifest bytes, scope public-practice-media-v3 for EMA3 or public-practice-media-v4 for EMA4, keyId pilot, empty forms, reader identity, ordered file sizes and hashes. B retains full semantic, source binding, decoding and encrypted activation checks.

## B downloader contract

1. Use a separately configured canonical private HTTPS origin. Omit credentials, cookies, referrer, personal identifiers and query strings. Reject redirects. GET /practice/v1/catalog returns application/json with a courses array. Each object contains exactly the six package fields above excluding review. No paths or arbitrary URLs. Filter by local approved manifest list, expiry and revision floor. Derive the relative path from the validated course ID.
2. HEAD or GET /practice/v1/g2-science.ema returns application/octet-stream attachment, Content-Length, Accept-Ranges bytes and strong ETag equal to the quoted full-file sha256. Check HEAD length against catalog bytes. Use one bounded range per GET, for example Range bytes=0-1048575 and If-Range with the exact strong ETag. Verify 206 Content-Range start, end and total, response length and unchanged ETag. A 200 replaces any partial prefix. Never append it. On 416 or changed metadata discard the partial and refresh the catalog. Unknown or expired courses return 404.
3. Report unique contiguous downloaded bytes over catalog bytes, separately from B's checked media bytes during import. Cancel with AbortController. Keep partials private, bounded and keyed by digest. Retry transient transport failures or 429/503 with jitter, honoring Retry-After, at most five retries. Stop on denial, TLS or integrity error. The service accepts 16 simultaneous handlers, sets Retry-After 5 when busy, accepts no request body and uses no-store. No app identity headers.
4. Before import require exact completed length and full-file SHA-256. Call importPractice only for the local encrypted profile with its build-pinned practice policy. Preserve the existing course on cancel or failure. Do not bypass B's signature, rollback, media and single-commit activation checks. Remove staging bytes after success or failed verification. Validate cold offline restart on hardware.

## Reproduction

From backend run `go test -race -count=1 ./cmd/practice`, `go vet ./cmd/practice` and `sh cmd/practice/check-ema3.sh`. The last command requires the pinned B Git object, Node and OpenSSL. It extracts three fixture scripts into temporary ignored output and uses a scoped test certificate. The compiled loopback server returned the exact 7,258-byte synthetic two-page fixture with structural audio frames after two range requests. Go tests also cover interrupted reads, stale validators, denied origins, corrupt bytes, wrong signer and scope, expiry, symlink and range rejection. No real voice, native playback, device network, release signing or hosting was tested.

## EMA4 voice compatibility

B f325cc3bef90eac67f2c380993dae9bef4666870 keeps the same catalog, pins, revision floor and range protocol. For EMA4 only, each audio descriptor requires voiceId and speech/{unit}/{page}/{locale}/{voiceId}.mp3. English admits bella or adam and Pashto admits omnivoice-peshawari. No Urdu narration or fallback voice. Check exact lesson body and source digest, canonical unique paths, distinct bytes across voices and structural tag-free mono 24 kHz frames. Reject voiceId on EMA3 and non-audio files, including null. A signed voice ID cannot authenticate the speaker. Require independent recording provenance and clearance before release.

From backend run sh cmd/practice/check-ema3.sh ema4 for the isolated compiled test server. Only this test process substitutes English qa-one and qa-two for the production set. The standard binary has no QA switch. The synthetic revision 5 fixture uses structural frame buffers without speech. It passed exact resumed transfer (4,405 bytes), with 15 negative cases rejected. The original EMA3 revision 4 check still passed (7,258 bytes). Evidence is in output/local/practice-ema4.log. No playback or speaker verification was performed.

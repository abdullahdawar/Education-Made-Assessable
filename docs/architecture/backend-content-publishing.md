# V3 content publishing

## Release procedure

1. Use a private staging area. Maintain a stable course slug, unit IDs and form IDs. Increment the revision above every previously activated revision for the course. Keep historical form versions and their grading definitions in protected database storage. Exclude official assessments, answer keys, scripts, executable content, personal data and unpublished recordings from the entire build input. Review actual bytes and rendered lessons. MIME sniffing and signatures cannot perform that review.
2. Have an educational reviewer and rights reviewer record their decisions independently of the package signer. Keep evidence in access-controlled records. Resolve any discrepancy before publishing. For every file, record the SHA-256 of the exact approved bytes, byte length, relative path, MIME and rights expiry in Unix seconds. Rights must cover at least another 180 days at each request. Renew well before that threshold or service of the whole course stops.
3. Sign the exact UTF-8 schema 1 manifest bytes with the offline Ed25519 private key. Export only the detached signature and manifest. Build optional signed deltas with an old full digest in baseDigest and the same complete target inventory. Unknown bases use the full release. Preserve signed bytes across transfer. Keep the private key and signing tooling off the server.
4. Install a read-only, immutable snapshot of approved assets. Each file name is its lowercase SHA-256 without extension in a flat directory. Give the serving account read access only. Do not reuse a writable authoring tree. Point Config.Publishing.Store at DirectoryStore(snapshotPath). Pass manifests and signatures through Config.Packages with nil Blobs. Pin trusted public keys by exact key ID through Config.ReleaseKey. Never use an ID as a path. The in-memory Config.Publishing=nil mode exists for development fixtures only and rejects audio.
5. Maintain Config.Publishing.Active separately from untrusted package inputs. Key it by course and store an Approval with the exact FullDigest, Revision, ReviewID, RightsID and PublicPracticeOnly=true. Include AudioSources only for recordings with independent approval. Approval references should be opaque evidence IDs. The loader checks pins and required fields. The operator must verify evidence, preserve the highest activated revision outside rollbackable deployment bundles and prevent rollback of that registry. Restoring a stale approval snapshot together with a matching old package defeats the pin.
6. Build a replacement handler before routing traffic. Startup validates every referenced asset, signature and policy entry. Extra objects in shared storage remain unreachable through the API unless referenced by an active signed inventory and the learner has a course grant. Smoke-test entitled and denied requests in staging and confirm mobile reader compatibility. Activate by routing to the verified instance and draining old instances. No public publishing endpoint exists.
7. To withdraw a course remove both the active pin and all corresponding manifests, replace all instances and stop affected old instances. In an emergency block the affected distribution routes at ingress first. Previously downloaded offline copies cannot be recalled immediately. To roll back lesson content re-review and re-sign the previous assets at a higher revision. Keep historical packages in controlled archival storage subject to rights and retention rules.
8. For routine signing-key rotation deliver the new public pin through an authenticated app update and server configuration before switching signers. Confirm adoption and keep the previous pin only for an approved overlap. On compromise freeze publishing, remove the pin on servers and clients, withdraw affected releases, investigate the signing environment and reissue reviewed releases at fresh revisions under a new protected key. Require a trusted app update before resuming downloads on affected clients.

## Reader and storage limits

Each manifest is at most 4 MiB. Files are capped at 64 MiB. JSON assets are capped at 4 MiB for bounded startup parsing. Split larger JSON before signing. Plain text, JPEG and PNG receive content-type checks on the first 512 bytes. Reader applications must treat text as inert and bound decoded image dimensions. Full image decoding, pedagogical review, answer-key screening and entitlement tests on physical devices remain release gates.

Audio requires audio/wav, a lowercase .wav suffix and an AudioSources entry mapping that exact inventory path to the digest of the reviewed source bytes. Only unmodified mono PCM16 at 16, 24 or 48 kHz with a canonical 44-byte WAV header and no ancillary chunks is accepted, up to 16 MiB. Do not approve restricted OmniVoice material, experimental Urdu recordings or held religious narration. No real recordings were used for verification. Leave audio disabled until mobile format handling and actual distribution rights are verified.

DirectoryStore pins file identity and checks size and modification time on open. Startup streams and hashes assets sequentially. This relies on immutable storage because file metadata alone cannot prove integrity after startup. Clients must verify the complete hash and length before atomic activation, including after resuming a download. A future BlobStore should pin an immutable object version and implement OpenBlob with independent context-aware seekable readers using bounded range requests. No remote provider was tested. Keep Range to a single header of at most 512 bytes and eight ranges. Excessive ranges produce HTTP 416. Prefer one range and use a new request proof for each retry.

## Reproduction

From backend/internal/v3 on 14 December 2026, Go 1.27.1 darwin/amd64, both commands passed.

```sh
EMA_V3_TEST=0 GOMAXPROCS=2 go test -run 'Test(Validation|PublishedAsset|ApprovedPCM)$' -count=1 -v .
EMA_V3_TEST=0 GOMAXPROCS=2 go test -race -run 'Test(Validation|PublishedAsset|ApprovedPCM)$' -count=1 -v .
```

The focused tests cover signed inventory rejection, trusted approvals, withdrawal, symlink rejection, disk reads, bounded ranges, simulated rights expiry after 180 days plus one second, synthetic silence, malformed WAV and mismatched source approval. No production content or cloud service was involved.

A short local startup microbenchmark on an Intel i9-9880H used generated plain text and a warm filesystem cache. Three iterations per size include pinning, opening, hashing, size and type checks and closing. At 1 MiB it recorded 304.48 MB/s and 6,421 allocated bytes per operation. At 16 MiB it recorded 319.43 MB/s and 6,445 allocated bytes per operation. Both reported 36 allocations per operation. The samples measure Go allocations for this code path only. They exclude fixture creation, OS cache memory, JSON parsing, TLS, SQL, learner downloads and production storage.

```sh
EMA_V3_TEST=0 GOMAXPROCS=2 go test -run '^$' -bench '^BenchmarkDirectoryVerify$' -benchtime=3x -benchmem .
```

## Document admission · 21 December

The integrated loader also accepts restricted static SVG up to 64 KiB and student PDFs up to 4 MiB. Require Approval.ReviewedFiles with the exact relative path and lowercase SHA-256 in addition to the signed inventory, review and rights evidence. Never produce this allowlist automatically from unreviewed files for release. Use a document review environment to inspect all pages, remove test sections, hidden content, annotations, embedded files and active features, and review the exact exported bytes. PDF marker checks are a secondary screen. The SVG subset permits simple geometry, groups and text only. The client must use inert image rendering. See TestReviewedDocuments. Replacement exams and protected schemes must remain outside the build.

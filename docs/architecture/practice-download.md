# Stream B private practice downloads

Baseline 1bb52dec769cf0c5913b7c5187711ee56430fa56. Transport contract and service from C 2e6ee05bc24110d7c1d0f71073f02c59c2865684, docs/architecture/practice-distribution.md. No live origin, signer, release policy or course is supplied.

Build with VITE_EMA_PRACTICE_ORIGIN set to one canonical HTTPS origin without a trailing slash. Require the separate [practice key and manifest allowlist](invitation-free-practice.md). The app pins the origin at build time and uses normal platform TLS verification. This does not implement a certificate pin. Only an open local practice profile shows Check for courses. No automatic contact during reopen. Fetch omits credentials and referrers and rejects redirects. The catalog supplies no URLs or trust roots.

The button shows contiguous saved bytes followed by verified media bytes. Cancel interrupts transport and staging up to the final atomic vault commit. Choose the same course again to resume. One partial per profile is retained in IndexedDB with AES-GCM ciphertext, fresh IVs and authenticated slot, digest and offset. The random key and slot live in the encrypted profile. The staging store exposes digest and chunk lengths. Switching downloads replaces that slot. Allow space for staging, old and new courses. Browser eviction can require another download. Immutable 1 MiB ranges require exact ETag, total, offset, 206 and length. Full 200 responses to range requests, stale validators and 416 clear the prefix and require a fresh attempt. No implicit downgrade. Integrity failures clear staging. The pinned MIT dependency @noble/hashes 2.0.1 computes SHA-256 incrementally. The importer reads bounded authenticated windows, checks the exact manifest against catalog and independent approval, and applies [EMA3](practice-preview.md) verification before activation.

Up to five retries per operation cover timed-out requests, interrupted bodies and exposed 429/503 responses. Respect Retry-After plus jitter. Stop automatic waits beyond two minutes and retain cooldown. An opaque fetch failure can mean TLS denial, so retry manually after checking the network. C's saturation response currently occurs outside its CORS handler. C should expose Retry-After to exact allowed WebView origins on saturation as well. Verify preflight and actual device Origin before any private device rollout.

## Reproduction in mobile

```sh
npm test
node_modules/.bin/oxlint src tests integration tools/test-download.mjs
EMA_QA_PREVIEW=../output/local/media3/fit sh tools/test-download.sh
git diff --check
```

Use the synthetic original.pdf, two raw grayscale pages and spoken.mp3 from the preview checkpoint. The test adds a third random grayscale page to cross 1 MiB. It builds the exact C command from Git, generates an ephemeral signer and a one-day loopback certificate, and scopes additional CA trust to the Node test. Node uses the actual client, fake IndexedDB and an originless native-style request. No Origin header is forged. The process stops the service before Playwright. Browser QA uses a separate simulated endpoint at practice.invalid with no TLS exception and no real service credentials. Do not distribute QA builds.

## Required voice contract before production

EMA3 and C both require speech/{unit}/{page}/{locale}.mp3 and unique paths. C disallows additional fields. No named voices were inferred or substituted. The existing device speech control remains separate from stored recordings. Proposed next coordinated change for A, B and C is EMA4 framing with signed scope public-practice-media-v4 and a required voiceId on lesson audio. Use speech/{unit}/{page}/{locale}/{voiceId}.mp3 and unique (unit,page,locale,voiceId) tuples. Restrict en to bella or adam and ps to omnivoice-peshawari. Require ledger-bound exact speaker, source, license and output digest for every variant. Reserve distinct synthetic IDs for isolated QA builds only. Display only verified variants, stop on source change, never substitute another speaker, language or device voice. Keep EMA3 strict. This proposal has no production approval or implemented selector.

## Results

- 34/34 unit tests passed, including tampered bytes and staged ciphertext, expired and unapproved offers, wrong revision, stale range responses, quota failure, cancellation during media verification, interrupted body and 429 delay. The previous installation survived failures.
- C loopback TLS returned the expected catalog and HEAD for 1,517,094 bytes. Cancellation after bytes 0–1048575 and profile reopen requested only bytes 1048576–1517093. The full transport digest, signed activation and offline MP3 retrieval passed with empty official history.
- TypeScript and production build passed. Chrome Playwright passed 1/1 in 13.3 s with synthetic responses, cancellation during the second range, browser restart and resume, cold offline restart, document display and MP3 playback through end. Lint and diff checks passed. No physical device, live WebView network, production voice or real curriculum clearance claim.

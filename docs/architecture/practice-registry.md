# Private practice catalog registry

B baseline f325cc3bef90eac67f2c380993dae9bef4666870. A inventory 5f8e367911b6092e234d3fcddb10a3bf6b0a641d. C snapshot 26bb4c31c2c0bee34fc11fdb50b2d6b5bbccd4a4.

## Identity handoff for A and C

Use [the exact registry](../../mobile/src/courseRegistry.json), SHA-256 05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164. Compare against A's local ema4-review/review.json courses keys. All 39 entries were marked held. Prior B grade evidence independently matches the same 39 IDs. The registry captures scope only. It contains no approved release digests.

| Grades | Exact ID construction | IDs | Structurally reviewable | Explicitly withheld |
|---|---|---:|---:|---:|
| 1–3 | g{grade}- followed by english, islamiyat, mathematics, pakistan-studies, science or urdu | 18 | 15 | 3 |
| 4–6 | Same plus computer-science | 21 | 18 | 3 |

Use exact lowercase IDs with no trimming, normalization, alternate spellings or aliases. Grade totals are 63, 60, 65, 72, 61 and 58 units (379). Reject g1-computer-science, g2-computer-science and g3-computer-science. All six islamiyat IDs are recognized as inventory metadata only. They are excluded even under a pinned synthetic digest. A and C should replace their previous grade/subject cross product with exact membership in the review-required subset before preparing or serving any new revision. Keep C's production holds. A's synthetic 39-row inventory and C's capacity fixtures must never become an approval list.

A genuine course still requires the independent review ledger, recording and derivative rights, H1 and religious exclusions and final manifest allowlisting. No real release is approved by this change. B retains the dedicated signer pin, exact manifest approval, signed course/revision match, expiry, rollback floor, language and voice restrictions, empty forms and local-only isolation. Catalog offers are untrusted until the entire signed package passes. Direct file import, direct download and cached display also apply the structural course gate.

## Capacity and verification boundary

Catalog metadata is limited to 64 KiB, 39 unique IDs and 3 GiB in declared transport bytes. The 66 MiB individual limit makes 2,574 MiB the effective mathematical maximum. Catalog checks do not fetch course files. Download stages one selected revision per profile in encrypted 1 MiB chunks. If available, the storage estimate must cover the missing transport suffix before requesting it. Estimates do not reserve space. Allow extra space for the installed course, new verified media, profile and storage overhead. Quota failure still leaves the installed revision active.

From mobile with dependencies installed and the existing synthetic fixtures under ignored output/local, run

```sh
npm test
node_modules/.bin/oxlint src tests integration tools/test-download.mjs
EMA_QA_PREVIEW=../output/local/media3/fit sh tools/test-download.sh
node tools/test-voices.mjs ../output/local/media4
git diff --check
```

The transport runner extracts C's main.go, snapshot.go and voices.go, builds a disposable loopback binary and scopes trust to one child Node process. Chrome tests use simulated responses, including a deliberately unsigned 66 MiB byte stream with the correct transport hash. That maximum-size case must fail admission and clear staging. It measures transfer capacity only. No real package or credentials are required.

## Results

- Node 40/40 passed, including independently checked inventory, rejected noncanonical and withheld signed IDs, 39 maximum-sized declarations, duplicate and overflow rejection and insufficient quota after HEAD with zero range GETs. No digest approvals returned zero offers. A single pinned synthetic digest returned one. Pinning every dummy digest returned only the 33 reviewable IDs.
- The scoped TLS client resumed C's 1,517,094-byte synthetic EMA3 package after the first MiB, verified and activated it, then recovered MP3 bytes offline. Chrome 2/2 passed in 44.9 seconds including learner progress, cancellation, resume, cold reading and playback. Separate EMA4 two-track QA regression passed 1/1 in 12.7 seconds. TypeScript, Vite, lint and diff checks passed.
- The Chrome capacity case exposed exactly one download button for 39 metadata rows. It staged 66 sequential ranges, rejected the unsigned payload, left zero partial records and opened no course. Immediately before the last range, navigator.storage.estimate reported 68,672,444 bytes of total origin usage. Across ten CDP samples, maximum used JS heap was 5,577,632 bytes and maximum backing storage was 50,702,791 bytes. These are sampled browser values, not peak RSS, native benchmarks or proof that 39 installed courses fit on a phone. Logs remain in ignored output/local/catalog39.
- Isolated iOS 26.5 simulator Debug build org.ema.qa.catalog39 succeeded with locked Swift packages. A QA driver created a disposable local profile, injected the synthetic signed EMA4 File into the app input, and played both tracks through end (1.25 s and 1.66 s). After simctl terminate and launch it reopened the profile, confirmed the second preference before playback and played it to completion again without reimport. QA policy blocked WebView connections. The test driver scrolled the reader and added a status overlay. This covers neither physical Files picker nor a live WebView HTTPS route, airplane mode, production voices, Android or transport progress on iOS. Screenshots played.png SHA-256 1bd17ae4e024fd241b2bb1b9d3c3c97d60534ce9e2c91987e8ab9598ea87f0a5 and cold-end.png SHA-256 a5edd9652a6d2a28b366482d294a5f500e59afa7cd596788cf9db2d3747ade02.

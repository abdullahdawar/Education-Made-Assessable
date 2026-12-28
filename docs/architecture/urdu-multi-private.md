# Private multi-course written migration · 29 December

A source 5ec77880264ddc24faffa09b9e00b838dd581d86. Owner-authorized isolated simulator QA. No public, educator, language or rights clearance inferred. Six English courses are outside the draft inventory. The six Islamiyat courses (496 held PDFs) and all H1 assessments stay excluded. The H1 Mathematics row below counts written drafts only. Grade 1 Urdu drafts stay separate from the five older Urdu course inventories.

## Inventory method and limits

From mobile with A pointing to that worktree and D to a new private output directory, use the following commands. Keep all paths, draft data, evidence and session inputs out of Git.

```sh
umask 077
python3 tools/urdu-inventory.py "$A" > "$D/rows"
swiftc -O tools/urdu-render.swift -o "$D/render"
"$D/render" "$D/rows" > "$D/pages"
# Filter rows in order to g2-science and g4-mathematics only as JSON in D/subset
mkdir "$D/png"
"$D/render" "$D/subset" "$D/png" > "$D/subpages"
python3 tools/urdu-summary.py "$D" "$A"
```

Checked 2,048 unique source PDF hashes and opened every page. For each draft, matched the unit and referenced source resource hashes, written file and eight PDF digests against the local manifest. Cross-checked lesson IDs and English source hashes against the base templates except Grade 1 Urdu and the distinct Grade 1 Science pilot format. Grade 1 Science and Pakistan Studies need explicit written-record mapping. All 368 existing originals matched Urdu asset references by digest and unit. Do not add them again. Review gates below name extra holds where known. Every untested course still requires review and explicit pins.

Each page was rendered in an aspect-preserving sRGB 1024 × 1448 canvas with a white background. PNG data retains color, with no PDF actions, fonts or links executed in the reader. This is a raster preview with fixed resolution. Original PDFs are retained separately. PNG counts equal additional page assets if admitted. Base assets include existing previews. The signed metadata and encryption overhead are additional. The 251 pilot derivatives matched an independent second render by original PDF hash and page number.

### Draft PDFs

| Course | Units | PDFs | Pages | PDF bytes | PNG bytes | Largest unit bytes | Base assets | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| g1-mathematics | 13 | 104 | 130 | 2753276 | 6289104 | 540709 | 374 | private-review-H1-held |
| g1-pakistan-studies | 8 | 64 | 80 | 1049540 | 3825692 | 493454 | 184 | written ID mapping |
| g1-science | 8 | 64 | 81 | 1153140 | 4161072 | 616984 | 205 | pilot mapping, written ID mapping |
| g1-urdu | 12 | 96 | 120 | 1645279 | 5089290 | 492413 | 1 | 19 gaps |
| g2-mathematics | 13 | 104 | 142 | 2255178 | 5852931 | 528846 | 356 | review |
| g2-pakistan-studies | 8 | 64 | 88 | 1618651 | 4308709 | 577891 | 183 | geographic-review-required, religious-specialist-required |
| g2-science | 10 | 80 | 120 | 2080983 | 5886469 | 659217 | 261 | simulator |
| g3-mathematics | 12 | 96 | 155 | 2448871 | 6712367 | 611957 | 319 | review |
| g3-pakistan-studies | 8 | 64 | 97 | 1618784 | 4394745 | 598852 | 189 | geographic-review-required |
| g3-science | 12 | 96 | 144 | 2254211 | 6242567 | 541236 | 276 | review |
| g4-computer-science | 4 | 32 | 56 | 817774 | 2542318 | 731970 | 108 | review |
| g4-mathematics | 10 | 80 | 131 | 2418840 | 6965231 | 775365 | 272 | simulator |
| g4-pakistan-studies | 11 | 88 | 146 | 2263285 | 7212088 | 755103 | 308 | review |
| g4-science | 10 | 80 | 130 | 2036526 | 6677156 | 694362 | 276 | review |
| g5-computer-science | 5 | 40 | 60 | 887613 | 2530824 | 516227 | 115 | review |
| g5-mathematics | 11 | 88 | 133 | 2092051 | 5790301 | 574694 | 256 | review |
| g5-pakistan-studies | 9 | 72 | 108 | 1688517 | 4872873 | 560381 | 207 | review |
| g5-science | 10 | 80 | 121 | 1866022 | 5527259 | 587239 | 233 | review |
| g6-computer-science | 5 | 40 | 60 | 845092 | 2399757 | 495079 | 115 | review |
| g6-mathematics | 8 | 64 | 96 | 1554295 | 4203741 | 565782 | 184 | review |
| g6-pakistan-studies | 11 | 88 | 132 | 2029304 | 5731956 | 571083 | 231 | geography-history-civics-review-required, religious-history-review-required |
| g6-science | 12 | 96 | 144 | 2287222 | 6631797 | 563754 | 252 | scientific-safety-review-required |
|Total| 210|1680|2474|39664454|113848247 | | | |

### Existing PDFs

| Course | Units | PDFs | Pages | PDF bytes | PNG bytes | Largest unit bytes | Base assets | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| g2-urdu | 10 | 80 | 81 | 2130715 | 4391086 | 507206 | 91 | existing |
| g3-urdu | 10 | 80 | 87 | 2386397 | 5084253 | 602615 | 97 | existing |
| g4-urdu | 13 | 104 | 113 | 2738975 | 6665355 | 593871 | 126 | existing |
| g5-urdu | 7 | 56 | 56 | 1203943 | 2700071 | 419547 | 63 | existing |
| g6-urdu | 6 | 48 | 48 | 1009321 | 2207476 | 393594 | 54 | existing |
|Total| 46|368|385|9469351|21048241 | | | |

Maximum page bytes 161732
Ordered PDF and page digest ledger SHA-256 2fe3d3f59850dec1b0953e5911a116c21be3581fa756d38a8539772187889a2c

## Migration contract

The v1 founder index and course manifest pins do not change during the upgrade. The two test courses use a second independent Ed25519 key under VITE_FOUNDER_SIDECARS in founder-batch mode. Only this mode with an explicit map enables the update picker. The prior two-revision Grade 4 experiment is mutually exclusive. A fresh simulator-only v1 index was instantiated from the independently pinned A template index. Only three base frames were signed and imported. No previous phone or simulator credentials were reused.

The URP1 file starts with four ASCII bytes, a big-endian uint32 length, then a 64-byte detached signature and exact UTF-8 JSON body. The target digest is SHA-256 over signature plus body. The build pins the exact course, installed base manifest digest, target digest and total bytes. The signed body binds founder-urdu-pages-v1, the simulator commitment and original session deadline, revision 1, Urdu only, ordered units, original source manifest digests, lesson IDs and English hashes, Urdu labels and bodies, PDF digests and each ordered page hash and byte count. Only image bytes follow, with no variable paths or executable documents. The packer independently checks the base index, selected source and derivative ledger pins before signing.

The reader accepts a first addition only. A replay or second overlay is refused. One course update can contain at most 13 units, eight documents per unit, eight notes pages, one page per worksheet, 2 MiB per page, 8 MiB per unit, 256 KiB for prefix and signed metadata and 32 MiB overall. Pages are verified and AES-GCM encrypted separately in IndexedDB with random staging identity, unique IVs and authenticated page addresses. The encrypted vault commits one pointer last after checking the installed base again. Existing media, course body, exercises, bookmarks and profile stay separate. Controlled failure drops staged rows. A hard process kill mid-write could leave inaccessible ciphertext pending cleanup. That scenario still needs a recovery test.

For private QA use a protected directory with the fresh simulator commitment in target and actual authorization evidence in authorization. Run `node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D"` then source D/env inside a disposable build copy only and run `node_modules/.bin/vite build --mode founder-batch`. The ephemeral private keys never enter the app. Session duration 3,500 seconds. Import the base files through the founder library, then use Manage courses and storage to add each signed .urp file. No school enrollment, public admission, Urdu audio, generic narration or official credit.

## Observed on iPhone 17 simulator, iOS 26.5

| Private test course | Original frame bytes | Update bytes | Signed header bytes | Additional pages |
|---|---:|---:|---:|---:|
| Grade 2 Science | 23,216,802 | 5,924,712 | 38,235 | 120 |
| Grade 4 Mathematics | 36,980,124 | 7,017,856 | 52,617 | 131 |
| Grade 3 English | 26,871,779 | Unchanged | None | 0 |

An external test driver supplied local chunks to the real file inputs, with network connections disabled by CSP. The manual Files picker was not exercised. A deliberately modified last Science byte was rejected and its saved unit reopened before the valid update. The first test driver expected an exact notes alt label that omitted the page number. Corrected the selector and repeated cold acceptance. The clean cold build had no incoming chunks. It reopened all three saved unit positions via the dashboard. The original first Science activity took two picks and its local 1/7 completion survived both updates and process restart. The prior reader kept this indicator in memory only. The private update build now saves locally completed round positions inside the encrypted book entry for that exact digest. No retroactive progress reconstruction. Source rounds, scoring and the 70 Science activity IDs are untouched. Grade 4 Mathematics still has no admitted rounds.

The final cold run advanced muted Science playback to 0.626 s Bella, 0.625 s Adam and 0.632 s OmniVoice after switching English and Pashto. This sampled playback progression only. All stored recordings and gaps remain as supplied. Urdu showed no audio controls. Another cold run visited all 20 upgraded units, counted 61 RTL lesson headings, checked math isolation and decoded all 251 PNG pages at 1024 pixels wide. Visual samples include the colored animal illustration and worksheet 7. Full-page text can be small at phone width. No linguistic or full legibility approval. Screenshots are in protected output/local/multi29. The test simulator, local signed packages, injected chunks and temporary PNGs were retired.

From mobile, npm test passed 61/61. npm run build, node_modules/.bin/oxlint src tests tools/multi-urdu.mjs and git diff --check passed. Ordinary JS contained no founder-urdu-pages, update picker, private clearance or founder index marker. Isolated tests rejected wrong base, course, device, expiry, scope, locale, unknown media, missing and oversized parts. Fake IndexedDB tests injected cancellation, quota failure on the third write and final hash corruption while retaining a readable prior encrypted set. No simulator disk was deliberately exhausted.

## Next gate

The measured page payloads fit bounded per-course delivery without concatenating base frames. Do not assume unseen metadata fits without measuring the final signed headers. Extend reviewed digest pairs one course at a time only after mapping source IDs, resolving specialist holds and validating every target on the intended build. Keep existing Urdu originals separate. Before wider use, test crash cleanup, free space on low-storage devices, zoom and math legibility, and a superseding overlay revision with a durable replay floor. The two-course allowlist remains closed to all other inputs.

## Interrupted-write checkpoint

The encrypted local profile now journals a random staging identity and exact target before writing any sidecar ciphertext. Final activation writes the active pointer, per-course revision floor and journal removal together. An unlock with an unfinished journal first claims the vault sequence, refuses a reference to active media, deletes just that staging prefix and then clears the journal. Recovery rolls back and requires a fresh file selection. It does not resume a partial file. An expired update cannot activate and equal or lower revisions cannot be reapplied after activation, including after course removal. The floor is profile-local. Restoring a previously removed update will require a newer authorized revision. Existing unjournaled orphan rows are not swept.

From mobile, node tools/test-urdu-recovery.mjs ran twice against disposable Chrome contexts. The test-only bundle exposes the post-admission writer, uses synthetic PNG pages and two encrypted local profiles, and crashes the renderer using CDP Page.crash after the third committed page. On re-entry, 11 rows remained when opening the unaffected profile, with its active page readable. Opening the interrupted profile removed three rows. The bookmark, local completion, media reference and saved voice selection survived. An expiry during staging rolled back. A fresh retry activated and decrypted after reopen. An equal revision was rejected after pointer removal and another reopen. This tests an actual Chrome renderer crash and IndexedDB. No iOS process kill, native SQLite fault, signed file selection or audio playback was exercised in this run.

The preview scroll region has keyboard focus, fit width and 50-point zoom steps from 100% to 400%. The synthetic 390 × 844 browser test checked full size, keyboard End, right edge and fit reset. Original files are unchanged. npm test passed 61/61, npm run build and node_modules/.bin/oxlint src tests tools/test-urdu-recovery.mjs passed. No private scope, picker or founder clearance markers were found in ordinary JS.

## Grade 1 unsigned input preparation

Stream A d5f5cf023f3174f4f92840db63f7683db9b43df1 supplied the normalized private projection. From mobile run `node tools/grade1-sidecar-plan.mjs "$A" ../output/local/multi29` against the protected inventory ledger. Two runs matched. It checks the projection digest, original book and template hashes, all 28 unit manifests, written sources, 224 PDF originals and the ordered derivative ledger. The two normalized arrays below include the source manifest, lesson labels and bodies, base English hashes, original PDFs and ordered color page hashes. These are SHA-256 pins over UTF-8 JSON.stringify(units), before device binding. They confer no admission.

| Course | Lessons | PNGs | PNG bytes | Unit array bytes | SHA-256 |
|---|---:|---:|---:|---:|---|
| Grade 1 Science |23|81|4161072|26877|537070b1bf55f151a8f493afe43df7552b64d897eca5ec8ebbeb954a13b15090|
| Grade 1 Pakistan Studies |16|80|3825692|26194|9f2398bf465d98525532ac8c5eee5aaf042a80d25a58a22442cf8d3fddb4c4fc|

The earlier mapping flags are resolved for these inputs. Safety, geography, faith and other review gates remain. Next validate regenerated color pages against these pins, then bind separately authorized pairs to a fresh simulator session. No change to the running two-course allowlist. Grade 1 Urdu requires a separate base revision. The plan verified eight unchanged original page objects among 27 Urdu-only pages, 120 PDF page hashes via the ledger, and candidate digest a11cfb5203d74301a18bb2c7b4972d64d404e6e1854b44cab138571ffde610f2. No placeholder English, signature, installation or audio.

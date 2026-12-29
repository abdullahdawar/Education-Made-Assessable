# Five private Urdu updates in one library

Stream B, 29 December. Started at 73c2a9ed475197d4e569b1e063858c7faac414c3. Owner-authorized simulator QA only. No physical transfer, publication, Urdu narration or inferred educational approval.

## Admission

The founder-batch build uses private-five-v1 with a version 1 policy, exactly five course pairs and five different Ed25519 keys separate from the original index key. Each pair fixes the original session manifest digest, signed header digest and frame length. Course, device, deadline, locale, revision, manifest, original document and ordered page hashes are verified. The four bilingual courses use founder-urdu-pages-v1 revision 1. Only Grade 1 Urdu uses founder-urdu-base-v2 revision 2 with the eight original bodies and 19 explicitly draft-backed additions. Each course commits independently. The original v1 index stays authoritative and unchanged during installation.

| Course | Units | Documents | Color previews | Signed bytes |
|---|---:|---:|---:|---:|
| Grade 1 Pakistan Studies | 8 | 64 | 80 | 3852227 |
| Grade 1 Science | 8 | 64 | 81 | 4188281 |
| Grade 1 Urdu | 12 | 96 | 120 | 5129336 |
| Grade 2 Science | 10 | 80 | 120 | 5924712 |
| Grade 4 Mathematics | 10 | 80 | 131 | 7017856 |
| Total | 48 | 384 | 532 | 26112412 |

## Reproduction

Use the protected inventory in [the inventory procedure](urdu-multi-private.md) as M. Create a fresh protected D with simulator bootstrap target, actual private authorization evidence and empty png directory. Combine the previously pinned subsets in order, first Grade 2 Science and Grade 4 Maths, then Grade 1 Science and Pakistan Studies, then Grade 1 Urdu. Preserve source ledger order within each group. Run from mobile with A pointing to the source worktree. Never source the private environment in an ordinary build.

~~~sh
swiftc -O tools/urdu-render.swift -o "$D/render"
"$D/render" "$D/subset" "$D/png" >"$D/subpages"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" private-five-v1
( . "$D/env"; node --experimental-strip-types tools/check-five.mjs "$D" "$A" )
python3 tools/urdu-summary.py "$M" "$A"
python3 tools/urdu-remaining.py "$M" "$A" | cmp - ../docs/architecture/urdu-remaining-inputs.json
npm test
npm run build
node_modules/.bin/oxlint src tests tools/multi-urdu.mjs tools/check-five.mjs
git diff --check
~~~

The combined ledger matched 7a67e307f5853e49a4b4439ef9d74b8839e13588876409fe315050e3c8f3e5e0. The independent check compared all 33 original index entries against the pinned unsigned templates with only session-bound fields recomputed. Verified 532 image byte ranges and bindings, 25 wrong-key failures and 45 invalid header cases. The original control was Grade 3 English. The other 27 untouched courses were checked at index level only.

## Native test

One disposable simulator, fresh Keychain commitment, 3500-second private window and in-memory signing keys. A local test driver supplied files through the reader file inputs, without manual Files picker or touch testing. Two synthetic profiles shared the app. The second had Grade 2 Science and its update. The primary imported six originals with 1111 media records, saved six bookmarks and completed one Grade 2 Science round. Four bilingual updates succeeded. A damaged Urdu-only update failed. After three encrypted pages of the valid retry, the driver paused a file read and the simulator app process was killed. Opening the second profile left 1907 records including 535 Urdu rows. Opening the interrupted profile recovered to 1904 including 532 Urdu rows. A clean retry completed and a replay failed. Both profiles together had 2024 records including 652 Urdu rows.

Cold launch with import parts absent and network blocked returned PASS 532 27 2024/652. The reader decoded every preview at 1024 pixels wide, matched all 27 Grade 1 Urdu body hashes in RTL sections, retained the six bookmarks and showed 1/7 practice progress. The bilingual updates bind 100 lessons. Grade 2 Science played Bella, Adam and OmniVoice before and after migration, each advancing past 0.6 seconds muted. This checks playback advancement only. Urdu showed no recording controls. No physical device was used. The simulator and disposable frame, chunk, driver payload and image copies were retired.

61/61 tests passed. Type check, production build, focused lint and diff checks passed. Ordinary production JavaScript contained none of the private-five-v1 marker, written scope names, Urdu document picker or founder device marker.

## Remaining private review

[Unsigned inputs](urdu-remaining-inputs.json) lists 17 remaining courses, 1296 PDFs and 1942 pages. No missing base unit or lesson ID mappings surfaced for those 17 in the existing inventory. For each ordered draft PDF, unsignedInputs binds the compact JSON array of rows [unit, manifest digest, PDF digest, ordered page strings]. Page strings contain page number, byte count and PNG SHA-256 separated by single spaces. Template and book hashes identify the unsigned base. These are review inputs only. A target signature and device-bound manifest cannot be pinned until a fresh authorized session. Recheck current sources, specialist holds and source-language mapping before selecting any next pair. Do not re-add the 368 existing Urdu PDFs. Keep H1, all six Islamiyat courses and all assessment and specialist holds intact.

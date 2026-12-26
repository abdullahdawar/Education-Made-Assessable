# RC02 · Grades 2–5 private reading acceptance

Frozen [RC02](native-rc02.json) at b9b1ef5831140f42c6ce9b392630f9b781e42701 against A 9b16d92ed2de26e40e71252b22511e48286ec67d. Evidence only. [Course results](native-rc02-middle.json) include unsigned course.json SHA-256 values from the signed revision 3 packages, audit digests and omitted locale IDs. The prior [Grade 1 and 6 evidence](native-rc02.md) remains separate.

| Grade | Courses | Offline units | Lessons | EN | PS | UR | AR held | Local rounds | Held rounds | File comparisons | TestPilot |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 6 | 60 | 142 | 122 | 98 | 20 | 2 | 182 | 238 | 844 | 46.01 s |
| 3 | 6 | 65 | 166 | 137 | 101 | 29 | 0 | 378 | 77 | 929 | 67.94 s |
| 4 | 7 | 72 | 218 | 179 | 152 | 39 | 3 | 399 | 105 | 1048 | 52.64 s |
| 5 | 7 | 61 | 125 | 111 | 94 | 14 | 2 | 350 | 77 | 917 | 53.38 s |
| **Total** | **26** | **258** | **651** | **549** | **445** | **102** | **7** | **1,309** | **497** | **3,738** | — |

## What passed

- Fresh Chrome profiles used Portal → Library → Reader. First use needs internet, a valid invitation, enrollment, device verification and signed download. Only a previously saved profile and installed, valid packages can reopen offline. No founder invitation workflow was exercised.
- Browser text, language and direction matched each available page body. English subjects have English text, Urdu subjects have Urdu text, and the other subjects have English and Pashto. All 1,096 supported bodies matched canonical lesson IDs and text. Seven additional Arabic Islamiyat bodies remain outside the supported locales. This is text coverage only. Reader speech depends on a matching installed local voice. No recordings, Pashto playback or middle-grade word highlighting were verified.
- Offline practice exercised local feedback and Grade 4 program goals and reset. Grade 2 includes seven four-pick and three five-pick rounds beyond the old 172-round inventory. Its 98 illustration-dependent and 91 specialized maths rounds remain excluded. All 308 religious rounds remain held. File comparisons covered 3,480 PDFs and 258 illustrations against separate local copies. No media or PDF delivery.
- Cold offline profile reopen retained the last selected unit per course. Reconnect synced an empty outbox. All 26 signed updates from revision 3 to 4 preserved unit selection. Updates changed revision only. Manifests had empty forms and only course.json. The server asserted zero practice definitions, events and credit. Local practice feedback is transient.
- Representative English second units exercised keyboard retry and success, reduced motion and horizontal fit at 390, 768 and 1280 CSS pixels. Targeted axe WCAG A/AA scans passed at 390 and 1280. Grades 4 and 5 additionally checked reader link focus and offline switching to other uninstalled middle grades and back. Separate profiles per grade do not establish simultaneous installation of all grades.
- Grade 5 alone exercised actual Portal cancellation and pause/resume against synthetic HTTP 429 responses. With a 2 s minimum, enrollment starts were 3.928 and 3.870 s apart. The changes retry used a fresh nonce after 3965 ms. Successful requests reached the isolated backend. Three targeted retry tests passed including synthetic encrypted outbox persistence, duplicate handling and proof verification. No shared-NAT load or native runtime claim.

## Recheck

Use a fresh archive of the pinned mobile and backend trees under ignored output/local, offline npm cache, the preserved projection-23 directory and existing private review copies. The Mac socket length limit required shortening test.sock to m.sock in the disposable verify.sh and pilot_test.go only. In the disposable h1.spec.js enable polish for grades 2–5, expect no animation in 2–3 even with motion enabled, exercise studyLink in 4–5 and select Grade 5 alone for throttle injection. After offline reopen in grades 4–5 select each other middle grade and assert absent reader and visible download, then reselect the enrolled grade and assert the saved maths unit. Product sources and converter bytes stayed frozen. All builds used independent ephemeral test keys. QA bytes differ from the frozen final1 payload.

```sh
(cd mobile && npm ci --offline --no-audit --no-fund)
export VITE_EMA_ORIGIN=https://127.0.0.1:8493 EMA_UX=polish
for n in 2 3 4 5; do
  case "$n" in
    2) review="$REV2" ;;
    3) review="$REV3" ;;
    4) review="$REV4" ;;
    5) review="$REV5" ;;
  esac
  env "EMA_G${n}_ASSETS=$ASSETS" "EMA_G${n}_REVIEW=$review" bash backend/integration/verify.sh
done
(cd mobile && node --experimental-strip-types --test tests/throttle.mjs)
```

ASSETS is unified-classroom. REV2 through REV5 are grade2-review, grade3-review, grade4-accelerated-qa and grade5-acceptance. Each invocation used socket-only ema_v3_backend_test. Local logs, per-course hashes, screenshots and the audit helper remain under ignored output/local/m. Rebuilding the converter inputs reproduced every recorded course and audit digest. The audit checked source inventory blobs, curriculum trees, per-unit log order and counts, locale text, held reasons and update coverage.

No release decision or review clearance. Next gate remains a fresh build with a reachable trusted private service followed by authorized iPhone testing of enrollment, offline process restart, native storage, throttling and signed update.

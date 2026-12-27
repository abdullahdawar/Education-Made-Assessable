# EMA5 ordered activity · B client handoff

Baseline 9b1cebd286e48c6262b30e0fee57fe498d0a291e. A review 41fa508070f7b22ccb69489f4cee1a00399c0fe6 reports 69 projected rounds and one selection-limit hold. C 7a6988f74c6408c343ac505bdcfae80390e8ff1b still rejects the five-by-four shape. No source revision, approval, authority or real recording changed here.

## Shared rule

- Only EMA5, verified scope public-practice-media-v5, local reader course g2-science, unit animal-features. Require exactly seven ordered rows round-1 through round-7. The fifth row must be round-5. Require its resourceId and the unit illustration ID both equal review-illustration. The signed course digest, picture, original and derivative hashes, locale checks and [all existing study gates](practice-study.md) still apply.
- A must verify the single source activity animal-feature-evidence before projection. The current wire format omits activity ID. B and C can enforce the signed slot and resource association, while the independent reviewer verifies the exact source projection. Keep all five tiles in their original order, including the distractor. Require take 4, exactly four integer solution indices in [0,4], no grid, valid complete localized public labels, prompt, hint and explanation. Compare four ordered indices directly. No answer-space enumeration, scoring service, event, unlock or official credit.
- A should update scripts/ema5-review.py at the selection-limit gate for this source slot only. Pass the verified or explicitly constructed EMA5 scope as the second argument of checkBook(book, scope) in scripts/ema4.mjs. Regenerate and inspect the unsigned draft and compare every projected choice and ordered index to source. Recompute all course-linked resource digests and review evidence. The previous 23,215,903-byte estimate excludes this row. Do not reuse the old proposal or remove the missing voice gate.
- C should keep the n == 5 and take == 4 rejection outside the exact slot above. Require exactly this shape at that slot and retain every structural, expiry, policy, digest, empty-form and voice check. Use mobile/tests/study-fixture.js orderedFixture with a disposable signer and {worksheets:0, pages:[], original:"unused"} for synthetic interop. Reject a reordered or absent slot, wrong resource, extra tile, extra pick or mismatched scope. The official validator and default checkBook(book) have no exception.

## Isolated iPhone Files test route

Run node tools/ordered-qa.mjs from mobile with the pinned dependencies. It creates a new ignored output/local/ordered5/pair-* directory, disposable Ed25519 key in memory, public QA metadata, synthetic-garden.ema and matching dist. Only that synthetic manifest digest and pin are configured. No school or catalog origin is supplied. Never mix pairs. Keep this payload separate from standard dist, release signing and review workflows.

1. After explicit device authorization use a separate QA project copy with its own app ID, never the installed RC04 ID. Copy the pair's dist to that copy's mobile/dist. Run node_modules/.bin/cap sync ios there. Use the existing approved development signing workflow on the named test phone. Do not copy the simulator driver, inject a fixture, change system trust or create an invitation.
2. Transfer only that pair's synthetic-garden.ema through an authorized local transfer into Files / On My iPhone. Ensure it is actually stored locally. Enable airplane mode and disable Wi-Fi. Create a disposable practice profile. Choose Add a signed practice file, then select the file. The iOS picker leaves extension filtering off because .ema may be unregistered. All size, signature, exact digest, scope and content validation still runs.
3. Choose activity 5. In the synthetic exercise swap the first two indicated choices to check retry, then follow the displayed order. Confirm 0/7 before success and 1/7 after. Force-close and reopen with the same profile, no file reimport. Feedback resets by design. Remove the QA file and profile/app per the agreed device retention plan.

The real Pashto Animal Features / investigate recording remains missing. No generic TTS or substitute speaker. Real testing requires permission for the named device, users, source, derivatives, models, output rights, storage and deletion, plus the signed review and exact approved artifact. No device, release or commercial clearance follows from this synthetic route.

## Verification

From mobile with existing synthetic worksheet and voice fixtures:

```sh
node_modules/.bin/tsc --noEmit
PYTHONPATH=tools python3 -B tests/study_projection.py
npm test
node tools/ordered-qa.mjs
node tools/test-study.mjs ../output/local/study5
node tools/test-voices.mjs ../output/local/media4
npm run build
node_modules/.bin/oxlint src tests integration tools/{ordered-qa,test-study,test-voices}.mjs
git diff --check
```

42/42 Node tests passed. The signed synthetic slot passed with unchanged choices and ordered solution, while the default reader, older scopes and official validator rejected the same shape. Invalid mappings and larger cases failed. The Python fixture preserved all five choices and rejected an unrelated source activity. Chrome offline study passed 1/1 in 25.8 seconds (70 synthetic interactions). Chrome two-track voice regression passed 1/1 in 8.1 seconds. TypeScript, build, lint and diff checks passed. An independent bundle string check confirmed both generated pairs contained their own pin and digest and neither pair was present in standard dist. The standard build contained an empty practice pin and manifest list and no QA voice IDs or labels.

An isolated iOS 26.5 simulator Debug build with resolved packages and app ID org.ema.qa.orderedfive used the first paired payload with a simulator-only DOM driver, WebView connections blocked and synthetic File injection. The driver verified that Check stayed disabled through pick three. It submitted a wrong permutation, observed retry at 0/7, then observed success at 1/7. After simctl terminate and launch it repeated those checks without reimporting. Status overlay and scrolling are test-only. The synthetic package SHA-256 was 3ed4c4e4ad715d409e0eb095cf0932ed498efd32059f5f681c2b76837492e988. Local evidence under output/local/ordered5 includes first-check.png and cold-check.png (SHA-256 5badf0c670915f34a0f050e4502026cd715e11fb21261fe5c136dbfee4b66079). No actual Files picker, physical iPhone, live transmission, real course import or reviewer approval was tested.

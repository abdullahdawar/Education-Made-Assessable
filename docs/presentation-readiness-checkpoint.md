# Presentation readiness checkpoint

For the current local Grade 1 private classroom and independent Narration Lab review, see the [OmniVoice integration checkpoint](grade-1-omnivoice-integration-checkpoint.md).


Base `f1757d5dbc5e766e6853317c392c7cb039b13fc1` on the existing V2 worktree. Presentation branch `feature/presentation-readiness`. The full Grade 1 bundle, approved written direction and external voice experiments are available locally. Curriculum-wide Peshawari rewrites are still pending. Existing databases and historical worktrees are preserved. See [synchronisation](presentation-synchronisation.md) and [meeting quick reference](../presentation/00_START_HERE.md).

## Local hosting and assets

- Lifecycle commands are `bash scripts/ema-demo.sh start|stop|restart|status|health|logs`. Use `open` to launch browser tabs explicitly. The frontend is on 5193, Go on 8193, and the independent Lab on 8766. A clean restart reused the same presentation database and reimported exactly 63 units and 254 recording rows. The older profiles and populated data remain separate.
- `output/local/grade1-review` holds the asset tree and baseline. `output/local/peshawari-pashto` holds the source-matched review bundle and track manifest for startup. Restore those folders from the existing private workspace if either is missing. See [Peshawari recovery](peshawari-pashto-continuation-checkpoint.md).
- `scripts/demo-learners.mjs` prepares distinct browser profiles. The fresh profile has no submitted tests. The unlock profile has one submitted Mathematics test. Reset rotates its anonymous session and leaves prior and unrelated rows intact.
- Open the parent folder's `EMA.code-workspace`. Meeting material is indexed in [START_HERE](../presentation/00_START_HERE.md). The Lab serves comparison material independently. Bella and Adam fallback clips are labelled prerecorded under `output/local/presentation/backup`.

## Verification completed

- Frontend tests (30), lint and TypeScript/Vite build passed. Go tests, vet and disposable MySQL integration passed.
- Curriculum validator reported zero structural gaps. The local bundle contains 6 subjects, 63 units, 166 topics, 64 activities, 126 notes PDFs, 882 worksheets, 189 unit assessments and 12 cumulative exams. The PDF checker parsed 1,008 documents and 1,070 pages with zero issues. The old validator's pending-audio counter follows its historical manifest. Use the active private manifest for narration counts.
- Repeated restart retained 238 English recordings and 16 experimental Urdu excerpts, with no Pashto recording in the demo database. The active manifest passed byte-hash and FFmpeg decoding checks. Terminal Kokoro demonstrated genuine local generation, validated and played. Measured synthesis was 6.87 seconds for a 7.06-second Bella clip at 769 MiB peak process RSS and 6.88 seconds for a 6.68-second Adam clip at 763 MiB.
- Browser classroom and policy suites passed all six subjects at 390 and 1440 px. A separate UI rehearsal exercised homepage navigation, both English voices, RTL, PDF delivery, the assessment submit dialog, marks/result display and the next-unit unlock. Repeating one assessment left the next unit locked. The Lab comparison and feedback workflow passed both viewport checks.
- The combined machine rehearsal took 45 seconds, including opening VS Code, the browser walkthrough, service probes, SQL, both live voices and audio playback. Presenter time boxes are in the meeting guide. Logs and rehearsal screenshots are in `output/local/presentation`. The validation initially found a missing PDF parser in the Lab environment. The existing migration-check environment supplied it. The unlock fixture initially assumed a multiple-choice first item. The prepared fixture now handles the actual first item without using an answer key.

## Remaining work

Educator review, the full Peshawari written rollout and future Urdu/Pashto voice work remain separate from meeting readiness. The public repository's historical answer-key exposure remains accessible. See [synchronisation and authentication](presentation-synchronisation.md). For the precise branch SHA, run `git rev-parse HEAD` from this checkout.

Publication is pending authentication. SSH returned `Permission denied (publickey)` and HTTPS lacked a configured login. The outgoing audit and exact SSH verification and push commands are in the [synchronisation report](presentation-synchronisation.md). Current services are verified and ready on ports 5193, 8193 and 8766.

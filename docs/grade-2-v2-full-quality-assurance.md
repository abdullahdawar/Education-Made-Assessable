# Grade 2 V2 technical acceptance

The six-course release audit was run from the isolated Grade 2 worktree based on `2895e3a`. [Release inventory and review gates](grade-2-v2-completion-report.md)

| Check | Evidence |
| --- | --- |
| Curriculum and import | The six subject validators and final inventory check cover 60 units, 383 mapped objectives, 142 topics and 242 narration source entries including two held Arabic blocks. The isolated MySQL review import used 60 units. A separate disposable MySQL run exercised backend integration. |
| Assessments and progression | Each unit has three forms and each subject has two cumulative exams. Course browser checks cover all 54 unit transitions and the separate exam routes. Two distinct valid final submissions are required. Repeats, drafts, abandoned attempts, games, homework and cumulative exams cannot unlock the next unit. Protected content stays inaccessible before unlock. Assessment definitions and answer keys stay in the ignored private pack. |
| Games and language | Course browser checks cover 420 rounds at 390px and 1440px, including touch or pointer and keyboard paths, hints, retry and replay where provided. Pashto presentations exercise RTL. Urdu coverage includes Urdu text shaping and RTL interactions. Native-language approval remains pending. |
| Print resources | Subject validators checked all 784 PDFs. Representative notes and worksheets were inspected visually. The English Pakistan map notes were reprinted on one page with the original illustration and lesson text. The delivered PDF matched the local file by SHA-256. The 656 PDFs from before Pakistan Studies retain byte identity. |
| Engineering | Frontend tests, lint and production build passed. Go tests and vet passed. Both local API health checks responded successfully. |
| Narration | Queue-only source checks were run. The Mathematics validator now compares its 76 hashes with the Mathematics entries in the shared queue. All Grade 2 narration holds remain in force. This audit did not test or regenerate Grade 1 audio. |

## Reproduction

- Build the isolated bundle with `curriculum/tools/build-grade-2-review.py --preserve-generated` using the existing browser-tools location and Chrome. Keep private form packs under the ignored `output/local/grade2-private` directory.
- Run the six subject and final checks under `curriculum/tools/validate-grade-2-*.py` with `output/local/grade2-review` and the existing PDF-check Python. The final validator checks the retained pre-Pakistan Studies baseline.
- Run the Grade 2 Playwright suites under `frontend/tests/browser` against the [review frontend](http://127.0.0.1:5196/grades/2) and [review API](http://127.0.0.1:8196/api/health) with synthetic learners. The browser logs and print captures stay in the ignored local review output.
- Run `npm test`, `npm run lint` and `npm run build` from the frontend. Run `go test ./...` and `go vet ./...` from the backend. Use the disposable MySQL harness for database tests and the existing Grade 2 review profile for imports.

Educator sign-off, native language review, qualified religious review and audio distribution approvals are tracked separately from technical acceptance.

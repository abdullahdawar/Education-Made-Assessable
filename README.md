# Education Made Assessable

For the current private Grade 1 Peshawari Pashto classroom, local URLs and resumption commands, see the [OmniVoice integration checkpoint](docs/grade-1-omnivoice-integration-checkpoint.md).


EMA gives primary learners a guided path from a lesson and activity to practice, feedback and the next unit. It is designed for children learning through English and Pashto written presentations, including Pakistani learners, with subject-specific narration. The classroom uses React, TypeScript and Vite, a Go REST API, and MySQL 8.

The curriculum registry supports Grades 1–6. The current complete local review is Grade 1 across Mathematics, English, Science, Urdu, Pakistan Studies and Islamiyat. Computer Science begins in the Grade 4 registry. Coursework development beyond Grade 1 is planned.

## Run the technical demonstration

From the existing V2 worktree on macOS, run `bash scripts/ema-demo.sh start` and open [Grade 1](http://127.0.0.1:5193/grades/1). Read the [meeting quick reference](presentation/00_START_HERE.md) for the workspace, learner profiles and speaking order.

The launcher requires Go as specified in `backend/go.mod`, Node/npm compatible with `frontend/package.json`, MySQL 8, and the prepared local review files. Set `EMA_MYSQL_BIN` if MySQL is outside `/usr/local/mysql/bin`. It starts a dedicated MySQL socket and imports Grade 1 into `ema-presentation`. The Lab uses the sibling project's Python environment and cached weights. `bash scripts/ema-demo.sh stop` stops the platform and any Lab instance owned by the launcher.

Use `bash scripts/dev.sh start` for ordinary development and see [configuration examples](.env.example). Local databases, assessment manuscripts, media, credentials and models belong outside tracked source. Review the [database guide](docs/DATABASE_GUIDE.md) before using a different profile.

## Repository guide

| Path | Responsibility |
| --- | --- |
| `frontend/src/platform` | Classroom routing, units, activities, assessment UI and narrator |
| `backend/cmd/api` | HTTP routes, marking, access rules and SQL migrations |
| `curriculum` | Authored lessons, objectives, validators and asset build inputs |
| `narration` | Offline generation and review manifests |
| `scripts` | Local provisioning, isolated tests and live presentation |
| `docs`, `presentation` | Engineering references and meeting guides |

[Architecture](docs/ARCHITECTURE.md) · [Codebase guide](docs/CODEBASE_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [TTS architecture](docs/TTS_ARCHITECTURE.md)

## Verify changes

Run `npm --prefix frontend test`, `npm --prefix frontend run lint`, `npm --prefix frontend run build`, and `bash scripts/test-db.sh`. The database script runs Go tests and vet with a disposable instance. See [browser setup](frontend/tests/browser/README.md) and [Grade 1 acceptance](docs/grade-1-v2-completion-report.md).

Classroom playback reads source-matched, pre-rendered MP3s. Kokoro Bella and Adam run locally on CPU. Urdu voices are private experimental excerpts. The Peshawari written direction is approved, with 14 draft comparisons and curriculum-wide application pending. Rejected Pashto recordings are Lab-only. [Model and pipeline details](docs/TTS_ARCHITECTURE.md)

Contributors should preserve curriculum objectives, assessment privacy and the two-distinct-assessments progression rule. Open a focused development branch and test changes in an isolated profile. See the [roadmap](presentation/06_DEVELOPMENT_ROADMAP.md) and [synchronisation and release constraints](docs/presentation-synchronisation.md).

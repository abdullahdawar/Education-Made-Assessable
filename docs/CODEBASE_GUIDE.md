# Codebase guide

Open the repository root README in the EMA workspace and follow these source anchors in order. In VS Code, use Go to File, then append the line number to the file name.

| File and line | Symbol or anchor | Role |
| --- | --- | --- |
| [frontend/src/main.tsx:5](../frontend/src/main.tsx#L5) | `createRoot` | Mounts React and selects the V2 classroom. |
| [frontend/src/platform/Platform.tsx:29](../frontend/src/platform/Platform.tsx#L29) | `function currentRoute` | Reads the current path and drives history-based navigation. |
| [frontend/src/platform/Platform.tsx:148](../frontend/src/platform/Platform.tsx#L148) | `function GradeSubjects` | Fetches the grade subject list and renders course links. |
| [frontend/src/platform/Platform.tsx:178](../frontend/src/platform/Platform.tsx#L178) | `function CourseJourney` | Renders ordered units and progress. |
| [frontend/src/platform/UnitViewer.tsx:13](../frontend/src/platform/UnitViewer.tsx#L13) | `function UnitViewer` | Renders localized unit sections, downloads, activities and player. |
| [frontend/src/platform/api.ts:20](../frontend/src/platform/api.ts#L20) | `async function request` | Fetches the REST API and maps non-success responses to errors. |
| [backend/cmd/api/main.go:18](../backend/cmd/api/main.go#L18) | `func main` | Chooses worker mode, DB and HTTP server. |
| [backend/cmd/api/database.go:12](../backend/cmd/api/database.go#L12) | `func openDatabase` | Configures the MySQL driver and connection pool. |
| [backend/cmd/api/v2_curriculum.go:67](../backend/cmd/api/v2_curriculum.go#L67) | `func registerV2Curriculum` | Registers curriculum GET routes and joins grade, course and subject data. |
| [backend/cmd/api/v2_assessment_api.go:296](../backend/cmd/api/v2_assessment_api.go#L296) | `func v2StartAttempt` | Pins the authorized learner and published assessment version. |
| [frontend/src/platform/Assessment.tsx:85](../frontend/src/platform/Assessment.tsx#L85) | `function AttemptForm` | Renders questions and sends responses to the Go API. |
| [backend/cmd/api/v2_assessment_api.go:386](../backend/cmd/api/v2_assessment_api.go#L386) | `func v2UpdateAttempt(` | Validates, locks and stores an attempt transaction. |
| [backend/cmd/api/v2_assessment_content.go:233](../backend/cmd/api/v2_assessment_content.go#L233) | `score(responses` | Scores objective responses and tracks pending marks. |
| [backend/cmd/api/v2_learner.go:166](../backend/cmd/api/v2_learner.go#L166) | `func v2Progress` | Derives access from distinct completed slots and persisted unlocks. |
| [frontend/src/platform/ActivityPlayer.tsx:23](../frontend/src/platform/ActivityPlayer.tsx#L23) | `function ConfigurableActivity` | Renders round interactions from published activity payloads. |
| [backend/cmd/api/v2_content.go:225](../backend/cmd/api/v2_content.go#L225) | `func importV2Bundle` | Validates assets and upserts curriculum. |
| [backend/cmd/api/v2_migrations.go:17](../backend/cmd/api/v2_migrations.go#L17) | `func migrateV2` | Applies the embedded migrations. |
| [narration/generate.py:30](../narration/generate.py#L30) | `def main` | Creates validated, versioned audio metadata from lesson notes. |
| [backend/cmd/api/v2_narration.go:178](../backend/cmd/api/v2_narration.go#L178) | `func serveNarration` | Checks availability and serves protected audio byte ranges. |
| [frontend/src/platform/NarrationPlayer.tsx:61](../frontend/src/platform/NarrationPlayer.tsx#L61) | `function NarrationSession` | Chooses section, language, voice and playback state. |
| [frontend/tests/browser/grade1-review.mjs:22](../frontend/tests/browser/grade1-review.mjs#L22) | `for (const engine` | Runs desktop/mobile Grade 1 checks. |

## A. Subject navigation

`GradeSubjects` calls the V2 API client for `/grades/{grade}/subjects`. The Go curriculum registrar resolves the grade and queries `v2_courses` and `v2_subjects`. The JSON response produces links to `/courses/{course}`. `CourseJourney` requests that course, receives its ordered learner-specific units and renders the journey. `UnitViewer` fetches the selected unit after the backend access check.

## B. Assessment submission

`AttemptForm` sends editable responses through the API client. `v2UpdateAttemptHandler` enforces method, origin, learner identity and payload constraints. `v2UpdateAttempt` checks the pinned assessment, validates responses, and persists the result with objective and pending marks. `v2PersistUnlocks` uses progression query results to remember access. Refresh the course to see the next unit. Repeat submissions to the same slot and cumulative exam submissions do not count as a second distinct test.

The legacy classroom remains in `frontend/src/App.tsx`. Version 2 browser routing is in `src/platform`. See `curriculum/tools` for authored content, migration checks and bundles, `backend/cmd/api/migrations` for storage, and `frontend/tests/browser/narration-policy.mjs` for player and language-policy coverage.

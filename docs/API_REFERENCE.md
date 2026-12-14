# V2 API reference

Local backend `http://127.0.0.1:8193`. The frontend proxies the same routes on 5193. IDs are numeric unless stated. Error responses include 400 for malformed paths or requests, 403 for a locked unit, denied origin or another learner's attempt, 404 for missing or unavailable content, and 500 for server failures. Assessment rate limits can return 429. Clients should rely on the returned HTTP status and message. Use one cookie jar for continuity and a matching Origin for mutations.

| Method and route | Purpose and response | Handler |
| --- | --- | --- |
| GET `/api/health` | Process liveness and service name | `main.go`, `newPlatformMux` |
| GET `/api/v2/grades` | Grade list | `v2_curriculum.go`, `registerV2Curriculum` |
| GET `/api/v2/grades/{grade}/subjects` | Subject/course IDs and labels for the grade | Curriculum registrar |
| GET `/api/v2/courses/{course}` | Course header and learner-specific ordered unit statuses | Curriculum registrar |
| GET `/api/v2/units/{id}` | Localized lesson payload and narration policy, gated by unit access | Curriculum registrar |
| GET `/api/v2/units/{id}/resources/{resource}` | Validated protected resource file | Curriculum registrar |
| GET `/api/v2/units/{id}/narration` | Eligible current media metadata | Curriculum registrar, `unitNarration` |
| GET `/api/v2/units/{id}/narration/{asset}` | Audio stream, supports Range, gated by learner and policy | `serveNarration` |
| GET `/api/v2/progress/{course}` | Anonymous learner's course progress | `v2_assessment_api.go`, `registerV2Assessments` |
| GET `/api/v2/units/{unit}/assessments` | Available unit assessment summaries | Assessment registrar |
| GET `/api/v2/courses/{course}/examinations` | Cumulative exam summaries and availability | Assessment registrar |
| POST `/api/v2/assessments/{assessment}/attempts` | Start or resume, send an empty object | `v2StartAttempt` |
| GET `/api/v2/attempts/{attempt}` | Owner's public attempt view | Assessment registrar |
| PUT `/api/v2/attempts/{attempt}` | Save with `{ "responses": { "question-id": "option-id" } }` | `v2UpdateAttemptHandler` |
| POST `/api/v2/attempts/{attempt}/submit` | Submit the same response shape, return objective marks and review state | `v2UpdateAttempt` |

```sh
curl -fsS http://127.0.0.1:8193/api/health
curl -fsS http://127.0.0.1:5193/api/v2/grades/1/subjects
curl -fsS http://127.0.0.1:5193/api/v2/courses/3
```

Health response example `{"status":"ok","service":"Education Made Assessable API"}`. The grade-subject query returns a `subjects` array. A course query returns `units` with identifiers and availability.

For a mutation example use a fresh demo learner and substitute the IDs obtained from its assessment list. The cookie file belongs in ignored local storage.

```sh
jar=$(mktemp)
origin=http://127.0.0.1:5193
curl -fsS -c "$jar" "$origin/api/v2/units/23/assessments"
# Replace ASSESSMENT_ID with an ID returned above.
curl -fsS -b "$jar" -c "$jar" -H "Origin: $origin" -H 'Content-Type: application/json' \
  -d '{}' "$origin/api/v2/assessments/ASSESSMENT_ID/attempts"
```

Player URLs come from metadata. The client never needs the physical file path or the private grading definition.

# Database guide

MySQL 8 stores curriculum state and demonstration learner progress. Local profiles have separate data directories and Unix sockets. `scripts/dev.sh` provisions its account, builds the API, applies migrations, imports the prepared bundle and registers narration. `database.go` reads the configured socket or address and connects through `database/sql`. Application assets remain outside SQL.

```mermaid
erDiagram
  v2_grades ||--o{ v2_courses : grade
  v2_subjects ||--o{ v2_courses : subject
  v2_courses ||--o{ v2_units : course_id
  v2_units ||--o{ v2_assessments : unit_id
  v2_assessments ||--o{ v2_assessment_versions : assessment_id
  v2_assessment_versions ||--o{ v2_attempts : version
  v2_learners ||--o{ v2_attempts : learner_id
  v2_learners ||--o{ v2_unit_unlocks : learner_id
  v2_units ||--o{ v2_unit_unlocks : unit_id
  v2_units ||--o{ v2_narration : unit_id
  v2_narrators ||--o{ v2_narration : narrator_id
```

| Migration | Tables and important fields |
| --- | --- |
| `001_curriculum.sql` | Grade IDs and subject slug; course `id` with unique grade/subject; unit `id`, course, position, slug, state and payload |
| `002_learners.sql` | Assessments keyed by unit/slot; versioned definitions; anonymous learners; version-pinned attempts with responses, marks and state; persisted learner/unit unlocks |
| `003_narration.sql` | Narrator ID, language, config hash and review flags; recording unit/section, source/model/audio hashes, location, duration and status |
| `004_course_examinations.sql` | Extends assessment slots to support two cumulative exams |

`v2_content.go` validates resources and upserts curriculum in a transaction. The importer validates question versions and source hashes, and repeated imports retain unique curriculum entries. Private definitions remain on the server and are excluded from the public attempt view. Narration source and config changes invalidate stale recordings.

### Read-only meeting commands

```sh
bash scripts/ema-demo.sh db-check
```

The launcher selects only its own isolated MySQL socket. The following examples expose aggregate counts and curriculum identity.

```sql
SELECT c.subject, COUNT(*) AS published_units
FROM v2_units u JOIN v2_courses c ON c.id = u.course_id
WHERE c.grade = 1 AND u.state = 'published'
GROUP BY c.subject ORDER BY c.subject;

SELECT n.language, COUNT(*) AS recordings
FROM v2_narration a JOIN v2_narrators n ON n.id = a.narrator_id
GROUP BY n.language;
```

Rotate the dedicated browser profile's demo session using the learner reset task. It starts a new anonymous learner while retaining prior rows. Avoid inspecting credential files, version definitions, individual responses and learner records during screen sharing.

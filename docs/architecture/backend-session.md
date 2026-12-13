# Copy-ready backend assignment
Start a separate registered Git worktree from feature/v3-offline-architecture. Read AGENTS.md and docs/architecture. Own backend/internal/v3 and isolated additive MySQL migrations only. Leave V2 mux wiring for coordinated integration. Inspect backend/cmd/api/v2_learner.go, v2_assessment_api.go and migrations/002_learners.sql. Preserve V2 cookie semantics and historical definitions. Implement the documented Go API behind an independent http.Handler.

1. Build enrollment, rotation, proof, revocation and learner-scoped authorization with injected clock and key providers.
2. Implement transactionally idempotent practice ingestion, immutable version lookup, server grading matching mobile fixtures, unique credit and ordered pull feed. Test concurrent duplicates, tampered payloads, stale versions, rollback and cross-profile denial.
3. Implement entitled manifest and hash-addressed blob delivery with ranges and delta fallback. Use synthetic signed fixtures only. Never export protected answers or restricted audio.

Use loopback 8393 and a new disposable ema_v3_backend_test only. Never run classroom scripts or touch narration workers. Run Go unit, race and isolated integration tests. Report exact results, migration rollback and blockers. Inspect status before commits, push feature checkpoints only. No main merge or deployment.

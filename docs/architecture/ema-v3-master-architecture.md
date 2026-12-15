# EMA V3 · engineering decision record · 13 December 2026

Base 36ae8df, remote Grade 3 V2 technical review. See ../grade-3-v2-completion-report.md for outstanding approvals. No Grade 4 remote head seen. Keep the V2 classroom live. Stream A owns curriculum, Python generators, lesson assets and narration admissions. B owns mobile and these contracts. Backend session owns new backend/internal/v3 adapters and additive migrations. Coordinate changes to existing routes, importers, CI and shared DTOs by reviewed PR. Never renumber published IDs.

```mermaid
flowchart LR
 React --> Learning --> Repository
 Repository --> SQLite
 Repository --> IndexedDB
 Repository --> Outbox --> Sync
 Sync <--> Go --> MySQL
 Python --> Review --> Signer --> Packages --> Repository
```

## Static audit and actions
- frontend/src/platform/api.ts fetches same-origin /api/v2 with credentials. Platform, UnitViewer and Assessment rely on requests for navigation, content and attempts. A cached page cannot grade or authorize. Extract pure renderers over local DTOs incrementally. Keep React and TypeScript.
- backend/cmd/api/main.go configures HTTP timeouts. v2_learner.go issues random 32-byte HttpOnly strict cookies with SHA-256 lookup and 365-day creation limit. Missing credentials silently create learners. Clearing cookies strands progress and shared browsers can mix learners. Require explicit enrollment, profile switch and revocation for V3. Never infer identity from a submitted ID.
- migrations/002_learners.sql binds attempts to version rows with JSON definitions and fingerprints. v2_assessment_api.go separates public views and transactional writes. v2Progress counts distinct submitted assessment IDs in slots 1–3 and remembers unlocks. Database IDs and ordered positions cannot identify content across installations. Preserve historical definitions server-side and isolate low-trust practice.
- v2_content.go validates relative resource paths and uses a transaction. v2_curriculum.go loads a unit before serving a listed resource with sandbox headers. Preserve entitlement checks when exporting. Never mirror the asset tree. Python curriculum/tools and legacy chapter sources coexist with V2 imports. Grade 1 V2 mathematics.json has zero units. Require a reviewed mapping and export allowlist before automation.
- NarrationPlayer.tsx streams audio. v2_narration_policy.go checks admission and rejection. Review playback implies no redistribution rights. Exclude recordings and remote video dependencies. Provide local synthesis and readable text.
- Go tests gate disposable DB scenarios behind environment flags. frontend/tests includes Node and browser cases. Add migration, disconnection, cross-device replay, quota and native process-kill suites. This source review does not certify deployed configuration or security.

## Integration decision · 15 December
The integration branch contains mobile ad01536 and backend 90e8752. Use the live handler and backend-integration-handoff.md for current wire behavior. The web and native profile vault, signed installer, history and practice engine share one transaction interface. Reading-only units have no form or credit semantics. V2 routing remains unchanged. The independent service team owns backend/internal/v3 and backend/cmd/v3. Integration owns mobile, backend/integration and the integration reports. Curriculum projection reads tracked authoring sources without changing them.

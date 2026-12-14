# Technical questions

| Question | Short answer | Deeper answer |
| --- | --- | --- |
| Why React and TypeScript? | Reusable classroom views and explicit data contracts. | Routed units share the same player, download list and assessments. TS catches structural mistakes during builds. Server authorization remains independent. |
| Why Go and MySQL? | Lightweight HTTP and relational consistency. | Go uses net/http and database/sql. MySQL enforces unique curriculum positions, version references and transactional learner updates. |
| What is REST here? | HTTP resources with clear methods. | GET retrieves course or attempt state; POST starts/submits and PUT saves responses. Local Vite proxies same-origin requests. |
| How do you add subjects? | Register a subject and author curriculum against it. | Use the subject registry and grade scope, stable unit/section IDs, localized payloads and verified resource imports. Submit a separate narration policy if needed. |
| How do marks and progression work? | The server scores objective answers and tracks pending review. | A pinned version provides the rubric. The learner advances after two distinct valid unit assessment submissions. Exams and repeated tests are independent. |
| How are answers protected? | Server-only definitions and a public question view. | Keep grading JSON out of public exports. The historical GitHub exposure remains a separate incident. |
| Can it scale? | Serving pre-rendered media helps. | Measure concurrent learners, DB query plans, cache behavior and storage before committing to topology. |
| What would deployment cost? | It depends on learner volume and media traffic. | Price compute, managed SQL or backups, private file storage, bandwidth and monitoring after measuring. There is no validated budget yet. |
| Security and technical debt? | It is a loopback review environment. | Production requires account/privacy requirements, storage isolation, lifecycle controls, operational alerts, access tests and a publication audit. |

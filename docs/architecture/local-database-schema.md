# Storage contract
Pilot SQLite ema_v3_pilot holds records(id TEXT PRIMARY KEY, body TEXT NOT NULL) with JSON values. IndexedDB uses auto-increment insertion order and a unique id index. package keys bind immutable course revisions. event keys bind unique submissions, pending until separate receipts exist. Single local pilot profile only.

Production normalization below. Use UUID keys except stable content slugs and integer versions. MySQL owns device bindings, version registry, event digest and receipt in a single transaction with a monotonically ordered change feed. Unique (learner,event_id), (form,version) and (learner,unit,form) credit. Index (learner,sequence). Migrate local schemas transactionally after backup.
```mermaid
erDiagram
 LEARNER ||--o{ DEVICE : enrolls
 DEVICE ||--o{ EVENT : writes
 PACKAGE ||--|{ UNIT : contains
 UNIT ||--|{ FORM : offers
 FORM ||--|{ VERSION : freezes
 VERSION ||--o{ EVENT : grades
 EVENT ||--o| RECEIPT : confirms
 LEARNER ||--o{ CREDIT : earns
```

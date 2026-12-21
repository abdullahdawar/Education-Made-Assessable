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

## Implemented integrated profile storage
The earlier records schema applies to the anonymous demo. Authenticated profiles use IndexedDB ema-integrated/profiles or SQLite ema_integrated profiles(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, body TEXT NOT NULL). The browser key is id. Each versioned encrypted envelope includes salt, IV and ciphertext. The profile snapshot holds the session, ordered event history with receipt state, cursor, pending chunks, installed revisions, retry schedule, playback positions and reading collections. Version 2 adds books. Version 1 upgrades on unlock in a single conditional write. Unsupported schemas fail closed. Backup export re-encrypts event identities and choices separately without session tokens.

## Integrated browser revision · 21 December

Schema 2 permits an encrypted companion library row under the profile ID plus .library. The root stores the expected library sequence. Write both rows in the same conditional transaction on changes, otherwise reuse the encrypted library. Old single-row profiles remain readable. A mismatched sequence fails closed. Native storage continues using one encrypted row. Optional activity sets and pending teacher responses live in the mutable profile. History export covers objective events only. Reinstallation can lose device-only reviews, activity flags, playback positions and unsent edits outside that export.

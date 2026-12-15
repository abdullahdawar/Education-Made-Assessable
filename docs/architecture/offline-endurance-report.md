# Offline endurance evidence · 15 December 2026

The mobile resilience suite advanced the calendar through 180 simulated days including a clock rollback. Each day contributed 20 generated submissions to an encrypted daily checkpoint. After reopening the profile, all 3,600 UUIDs were distinct and delivered in original order over 36 simulated batches of 100. Concurrent sync callers shared one run. Server mocks accepted no local score. A conflicting incoming event preserved the original local choice and quarantined the event.

Separate Chrome and MySQL testing advanced server time by 181 days, forcing rotation with a still-valid refresh token. Chrome terminated and reopened while offline. A dropped receipt led to a duplicate acknowledgment with three total durable rows. The server suite also ran TestOfflineRestore. TestReconnectLoad was explicitly skipped in this integration run. See backend-performance-report.md for independent backend evidence.

The seven mobile tests include wrong-password rejection, profile isolation, encrypted backup and idempotent merge, stale writer rejection, simulated quota exhaustion and a failed schema-1-to-2 migration followed by successful reopen. Quota and migration faults used injected storage failures. The SQLite adapter test runs Node SQLite. No 180-day wall-clock trial, phone power interruption, browser eviction study or physical low-storage test has occurred.

A full encrypted profile rewrite occurs on each normal save. The long simulation used daily batches and cannot establish per-tap latency at scale. Measure latency, free-space headroom and memory on low-end phones. Backups cover history only and require the corresponding installed assessment revisions. Retain old definitions for restores.

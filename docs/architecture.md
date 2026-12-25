# Life App / architecture

Personal mobile-first PWA. First feature: training. Future modules can share the shell and storage infrastructure; no premature common domain schema.

## Boundaries
- `src/app`: shell, router, shared UI and application boot.
- `src/features/training/domain`: exercise identity, program schema, set recording and export rules, independent of browser.
- `src/features/training/storage`: Dexie schema and transaction boundaries.
- `src/features/training/ui`: import preview, active workout, history, exports.
- `src/components/ui`: shadcn primitives.

## Data
An exercise has a stable ID and explicit aliases. A program has named sessions and ordered exercise prescriptions. Executed workouts have a program/session snapshot separate from the plan; each exercise has completed sets. The weight basis and rep/time unit are recorded explicitly. Sessions persist after each change. Previous actual results are suggestions, never automatically counted as completed.

Import: JSON with schemaVersion. Exact ID or normalized known alias resolves identity; unknown ID/name or conflict is surfaced for a decision (create or link). Import applies only after confirmation and preserves old workouts. Export: selected month, Markdown for agent review and CSV one row per set, plus independent full JSON backup including programs and exercise catalog.

## Acceptance
Import a sample A/B/C program, start A, complete two different sets, reload, resume, finish, export the selected month, repeat program import and confirm history intact. Offline use after the first successful load. Verify mobile layout and no hidden private-data transmission.

## Initial release schema and rest settings
The initial release includes all four stores in a single declaration. The internal version number remains 2 only so a development database is not downgraded. Resolution priority: per-exercise override, global override, imported prescription. Blank removes an override; zero disables timer. Backup exports preserve these settings. The active workout stores actual sets as before.

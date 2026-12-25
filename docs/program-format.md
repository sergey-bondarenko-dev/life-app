# Training program JSON v1

The coding agent should generate valid JSON using the following documented structure. Do not use prose, markdown fences, unknown keys, invented historical results, or automatic exercise IDs for an already-known exercise. Ask the user to export/share their exercise catalog when changing programs.

```json
{"schemaVersion":1,"name":"Дом — пример","sessions":[{"id":"a","name":"A","exercises":[{"exerciseId":"goblet-squat","name":"Гоблет-присед","aliases":["Гоблет присед"],"sets":2,"minReps":10,"maxReps":15,"measurement":"reps","weightBasis":"total","restSeconds":120,"optional":false}]}]}
```

- Each named session ID is unique within the program. Exercise IDs are stable across programs. Use explicit known aliases; do not confuse exercise variants.
- `measurement`: reps or seconds. minReps/maxReps denote target count or seconds respectively (use actual measurement to interpret).
- `weightBasis`: total, per-hand, added, bodyweight. Values represent kilograms, not equipment count.
- `restSeconds`: recommended duration, not a medical instruction. `optional`: may be skipped.
- `sets`, `minReps`, `maxReps`, `restSeconds`: nonnegative integers; counts and range must be positive and ordered.
- A missing completed set or RPE is not zero.

Optional fields: program/session/exercise instructions (string); exercise minSets (positive integer, <= sets). Keep in-scope alternatives as distinct session IDs and label mutually exclusive variants in instructions. Do not invent fixed weights.

Agent workflow: export exercise-catalog.json from Programs. The file contains schemaVersion and exercises with id, name and aliases. Use existing id as exerciseId and the canonical name in new programs. Only assign a new ID for a truly new exercise. Exact ID or registered name/alias preselects existing; an unknown exercise defaults to create; ambiguous matches require review. The user can change any proposal before import.

# Training Endpoints Technical Overview

This is a focused exercise reference. For the complete API and other fitness
routes, see [API_DOCUMENTATION.md](API_DOCUMENTATION.md). All exercise routes
require `Authorization: Bearer <token>`, including available exercises.

## Endpoints

| Method | Route | Behavior |
| --- | --- | --- |
| GET | `/api/exercises/available` | Global exercises plus those created by the current user; optional `category` and `difficulty` filters |
| POST | `/api/exercises/available` | Creates a user-owned exercise; `201` |
| DELETE | `/api/exercises/available/:id` | Deletes an owned exercise; global exercises cannot be deleted by users |
| POST | `/api/exercises/finished` | Logs a completed or cancelled exercise; `201` |
| GET | `/api/exercises/finished` | Current user's records, newest date first; `[]` when empty |
| GET | `/api/exercises/finished/stats` | Totals, completion rate and current-day streak |
| GET | `/api/exercises/finished/summary` | `groupBy=week` (default) or `month`; ISO-week or `YYYY-MM` periods |
| PUT | `/api/exercises/finished/:id` | Updates an owned record; accepted fields: `name`, `duration`, `calories`, `state` |
| DELETE | `/api/exercises/finished/:id` | Deletes an owned record; `200` |

## Requests and responses

Available exercise: `{ "name": "Running", "duration": 30, "calories": 250,
"category": "Cardio", "difficulty": "Beginner" }`. `category` and `difficulty`
are optional; defaults are `Other` and `Beginner`. Valid categories:
`Cardio`, `Strength`, `Flexibility`, `HIIT`, `Other`. Valid difficulties:
`Beginner`, `Intermediate`, `Advanced`. The response adds `id` and `userId`;
global records use `null` for `userId`.

Finished exercise:

```json
{
  "name": "Running",
  "duration": 30,
  "calories": 250,
  "date": "2026-04-27T10:00:00.000Z",
  "state": "completed"
}
```

`duration` is in **minutes** (the DTOs and examples use minutes).
`state` is `completed` or `cancelled`; `userId` is taken from JWT. The response
includes `id`, `userId` and the input fields. The service returns a 404 when
an owned finished record is not found; deleting someone else's available exercise
returns 403.

Stats return `{ "totalSessions": 0, "totalCalories": 0, "totalDuration": 0,
"streakDays": 0, "completionRate": 0 }`. `completionRate` is a percentage
(`0` to `100`). Stats count all recorded sessions, calories and duration;
streak uses completed exercises on consecutive days ending today.

## Persistence and source

MongoDB collections `availableExercises` and `finishedExercises` use the default
connection. Both have timestamps. Available exercises are global when `userId`
is null/missing; finished exercises always belong to a user. The code is in
[exercises.controller.ts](score-api/src/app/controllers/exercises.controller.ts),
[exercises.service.ts](score-api/src/app/service/exercises.service.ts),
[exercise.dto.ts](score-api/src/app/dto/exercise.dto.ts),
[available-exercise.dto.ts](score-api/src/app/dto/available-exercise.dto.ts), and
[exercise.schema.ts](score-api/src/app/schema/exercise.schema.ts).

```bash
curl http://localhost:3000/api/exercises/available \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

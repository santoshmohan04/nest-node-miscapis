# Swagger Documentation Status

Swagger UI: `http://localhost:3000/docs`. The API itself is under `/api`.
This inventory describes the current decorators, not a claim that every endpoint
has complete request/response documentation. See [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
for the route and response reference, and [SWAGGER_DOCUMENTATION_GUIDE.md](SWAGGER_DOCUMENTATION_GUIDE.md)
for Swagger usage and remaining documentation work.

| Controller | Swagger tag | Routes | Auth documentation |
| --- | --- | --- | --- |
| App | none | `GET /api` | Public |
| Authentication / Profile / Users | Authentication, Profile, Users | `/auth`, `/profile`, `/users/fcm-token` | Method-level bearer annotations on protected routes |
| Employees | Employees | `/employees` | Public |
| Games | Games | `/games/scores` (SSE), `/games/stop` | Public |
| Threads / Messages | Threads, Messages | `/threads`, `/messages/:threadId` | Bearer |
| Bot | Bot | `/bot/intent` | Bearer |
| Exercises | Exercises | `/exercises/available`, `/exercises/finished` and subroutes | Bearer |
| Workout Plans | Workout Plans | `/workout-plans` | Bearer |
| Goals | Goals | `/goals` and subroutes | Bearer |
| Home | Home | `/home` | Public |
| Notes / Folders | Notes, Folders | `/notes`, `/folders` | Bearer |
| Products | Products | `/products` and subroutes | Public |
| Cart / Orders / Addresses | Cart, Orders, Addresses | `/cart`, `/orders`, `/addresses` | Bearer |
| Recipes | Recipes | `/recipes` and subroutes | Public; create optionally reads a bearer token |
| Comments | Comments | `/recipes/:id/comments`, `/comments/:id` | Runtime guard on writes; missing method-level bearer annotations |
| Ratings | Ratings | `/recipes/:id/rate`, `/recipes/:id/ratings` | Runtime guard on rate; missing method-level bearer annotation |
| Favorites | Favorites | `/recipes/:id/favorite`, `/users/me/favorites` | Bearer |
| Recipe Categories | Recipe Categories | `/recipe-categories` | Public |
| Shopping List | Shopping List | `/shopping-list` | Bearer |
| Uploads | Uploads | `/uploads/recipe-image`, `/uploads/images` | Public |
| Meals | Meals | `/meals`, `/meals/:slug` | Public |

## Pending documentation work

- Add `@ApiOperation` and response schemas for employee, bot, threads/messages,
  workout plans, shopping list, meals, recipe categories, comments, ratings,
  favorites, uploads and games.
- Add `@ApiBearerAuth()` to the protected comment/rating methods; mark public
  methods separately rather than marking whole controllers protected.
- Add a global bearer security scheme via `DocumentBuilder.addBearerAuth()`.
  Existing `@ApiBearerAuth()` references need that scheme to expose an Authorize button.
- Add multipart schemas for the `file` (recipe) and `image` (meal) fields.
- Add explicit SSE documentation for games and request schemas for employee
  operations (`Partial<Employee>` currently does not describe fields in Swagger).
- Review manually supplied example responses that differ from runtime, such as
  auth `/me`, cart/order messages and e-commerce totals.

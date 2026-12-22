# Swagger Documentation Guide

Swagger UI: `http://localhost:3000/docs`. The API base is
`http://localhost:3000/api`. The OpenAPI JSON is normally served at `/docs-json`.
The configuration is in [main.ts](score-api/src/main.ts).

## Current coverage and limitations

- Most route groups are tagged and discoverable. Detailed operation and response
  decorators are present on authentication, products, cart, orders, addresses,
  exercises, recipes, goals, home, notes and folders.
- Some routes only have tags: employees, bot, games, threads/messages, workout
  plans, meals, shopping list, recipe categories, comments, ratings, favorites,
  and uploads. Inspect their DTOs and controllers, or use the canonical
  [API documentation](API_DOCUMENTATION.md).
- The Swagger builder does **not** currently call `addBearerAuth()`. The
  controllers reference a bearer scheme, but the global scheme/Authorize button
  is not registered. Add the scheme before relying on Swagger authorization; for
  now use curl, a REST client, or a browser request with the header
  `Authorization: Bearer <access_token>`.
- For multipart uploads, Swagger does not declare the form fields yet. Use
  `file` for `POST /api/uploads/recipe-image` and `image` for
  `POST /api/uploads/images`.
- Games SSE is implemented at `GET /api/games/scores`; Swagger may not show
  its event stream semantics. `POST /api/games/stop` stops the shared stream.
- The manual examples in some controllers are illustrative and can differ from
  service responses. The [route reference](API_DOCUMENTATION.md) describes the
  implemented behavior.

See [SWAGGER_MODULES_STATUS.md](SWAGGER_MODULES_STATUS.md) for exact pending
annotations and [SWAGGER_TESTING_GUIDE.md](SWAGGER_TESTING_GUIDE.md) for a
manual test workflow.

## Swagger conventions

- `@ApiTags` groups operations. `@ApiOperation` describes a route.
- `@ApiBody`, `@ApiParam`, and `@ApiQuery` document inputs.
- `@ApiResponse` describes status codes and response shapes.
- DTOs use `@ApiProperty` / `@ApiPropertyOptional`; `class-validator` enforces
  runtime validation separately.
- `@ApiBearerAuth()` is for protected methods/controllers. For mixed public and
  protected controllers (comments/ratings), add it to the protected methods only.
- For a public endpoint that optionally uses a bearer token (recipe creation),
  document that it works anonymously and that a token supplies `authorId` when
  omitted. Do not mark it as mandatory.

## Running and verifying

```bash
npm run start:dev
curl http://localhost:3000/docs-json
curl http://localhost:3000/api
```

For a protected request:

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

The bearer token is returned as `access_token` from registration/login. The
Swagger Authorize input, once configured, takes the token itself (without the
`Bearer ` prefix); curl uses the full header shown above.

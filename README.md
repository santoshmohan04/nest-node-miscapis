# Thescore API Workspace

Nx monorepo containing the `score-api` NestJS backend and `score-api-e2e` tests.

## Prerequisites

- Node.js LTS
- npm
- MongoDB (local or remote)

## Setup

1. Install dependencies:

```bash
npm ci
```

2. Create your environment file:

```bash
cp .env.example .env
```

On PowerShell: `Copy-Item .env.example .env`.

3. Update the required values in `.env`:
- `MONGODB_URI`
- `MONGODB_ESTORE_URI`
- `MONGODB_RECIPES_URI`
- `MONGODB_MEALS_URI`
- `JWT_SECRET`
- `JWT_EXPIRATION`

Use placeholder values in `.env.example`; never commit real credentials.

## Run

```bash
npm run start:dev
```

The API runs under `/api` and Swagger is available at `/docs`.

## Common Commands

```bash
npm run lint
npm run test
npm run build
npm run e2e
```

## Project Layout

- `score-api/` – main NestJS API
- `score-api-e2e/` – e2e tests
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) – canonical route, payload and integration reference
- [TRAINING_ENDPOINTS_OVERVIEW.md](TRAINING_ENDPOINTS_OVERVIEW.md) – focused exercise API reference
- [SWAGGER_DOCUMENTATION_GUIDE.md](SWAGGER_DOCUMENTATION_GUIDE.md) – Swagger conventions and usage
- [SWAGGER_TESTING_GUIDE.md](SWAGGER_TESTING_GUIDE.md) – step-by-step manual testing
- [SWAGGER_MODULES_STATUS.md](SWAGGER_MODULES_STATUS.md) – current documentation coverage and pending work
- [COPILOT_PROMPTS.md](COPILOT_PROMPTS.md) – optional Angular integration prompts (not backend implementation status)

The former `score-api/COMPLETE_API_DOCS.md` was removed because it duplicated
the main API guide and contained unimplemented routes. Use the canonical guide instead.

`npm run e2e` runs Jest against a running API (start it first); its current test
only checks `GET /api`. Unit/controller tests are run with `npm test -- --runInBand`.

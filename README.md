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

3. Update the required values in `.env`:
- `MONGODB_URI`
- `MONGODB_ESTORE_URI`
- `MONGODB_RECIPES_URI`
- `MONGODB_MEALS_URI`
- `JWT_SECRET`
- `JWT_EXPIRATION`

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
- `API_DOCUMENTATION.md` – API notes
- `TRAINING_ENDPOINTS_OVERVIEW.md` – additional endpoint guidance

# Score API - Complete Documentation & Integration Guide

## Table of Contents
1. [Overview](#overview)
2. [Backend Stack](#backend-stack)
3. [Authentication](#authentication)
4. [API Endpoints](#api-endpoints)
   - [Authentication & User Management](#-authentication--user-management)
   - [Profile](#-profile)
   - [Employee Management](#-employee-management)
   - [Games (Real-time Scores)](#-games-real-time-scores-via-sse)
   - [Threads & Messages](#-threads--messages)
   - [Bot (Intent Detection)](#-bot-intent-detection)
   - [Exercises](#-exercises)
   - [Workout Plans](#-workout-plans)
   - [Goals](#-goals)
   - [Home Dashboard](#-home-dashboard)
   - [Notes & Folders](#-notes--folders)
   - [E-commerce (Products, Cart, Orders, Addresses)](#-e-commerce---products)
   - [Meals](#-meals)
   - [Recipe Management](#-recipe-management)
5. [curl Examples](#curl-examples)
6. [Frontend Integration Guide](#frontend-integration-guide)
7. [Data Models](#data-models)
8. [Environment & Config Notes](#environment--config-notes)
9. [Improvements & Recommendations](#improvements--recommendations)

---

## Overview

**Base URL:** `http://localhost:3000/api`

**Swagger UI:** `http://localhost:3000/docs`

The Score API is a comprehensive backend service built with NestJS that provides functionality for:
- User authentication and management
- Employee CRUD operations
- Real-time game scores (Server-Sent Events)
- Chat threads and messages
- Bot intent detection
- Exercise tracking (available exercises, finished exercises, stats, weekly/monthly summaries)
- Workout plan management
- Weekly goal tracking
- E-commerce features (Products, Cart, Orders, Addresses)
- Public home dashboard and authenticated notes/folders
- User-scoped notes, checklists, and note folders
- User-scoped projects, tasks and bookmarks
- Meal catalog
- Recipe Management System (Recipes, Favorites, Ratings, Comments, Image Uploads, Shopping Lists, Categories)

---

## Backend Stack

### Core Framework & Runtime
- **NestJS** - Progressive Node.js framework
- **Node.js** - JavaScript runtime
- **TypeScript** - Typed JavaScript

### Database
- **MongoDB** with Mongoose (v8+)
- **Multiple Database Connections:**
  - default connection – auth, employees, exercises, goals, workout plans, threads, messages, notes, folders, projects, tasks and bookmarks; bot intent detection is stateless
  - `estore` database – e-commerce features (products, cart, orders, addresses)
  - `recipes` database – recipes, categories, favorites, ratings, comments and shopping lists
  - `meals` database – meal catalog

### Authentication & Security
- **Passport.js** – Authentication middleware
- **JWT** (`@nestjs/jwt`) – Token-based authentication
- **passport-jwt** – JWT strategy for Passport
- **bcrypt** – Password hashing

### Validation & Transformation
- **class-validator** – DTO validation
- **class-transformer** – Object transformation

### Additional Libraries
- **RxJS** – Reactive programming (SSE)
- **UUID** – Unique ID generation for uploaded file names
- **Multer** (`@nestjs/platform-express`) – File upload handling

### Development Tools
- **Nx Monorepo** – Build system and monorepo management
- **Jest** – Testing framework
- **Swagger** (`@nestjs/swagger`) – API documentation (served at `/docs`)
- **ESLint** & **Prettier** – Code quality and formatting

---

## Authentication

### How Authentication Works

The API uses **JWT (JSON Web Token)** based authentication with a bearer token strategy.

#### Authentication Flow:

1. **Register** a new user → `POST /api/auth/register`
2. **Login** with credentials → `POST /api/auth/login` → Receive JWT token
3. **Use token** in subsequent requests via `Authorization: Bearer <token>` header
4. **Token validation** happens automatically for protected routes
5. **Logout** invalidates the token by adding it to a database blacklist → `POST /api/auth/logout`
6. **Refresh** an expiring access token with `POST /api/auth/refresh-token` using the refresh token from login/register. Refresh tokens are rotated once, expire after 7 days, and are revoked on logout or password changes.

#### JWT Configuration:
- **Secret Key:** Read from the `JWT_SECRET` environment variable in `.env`
- **Token Expiration:** `JWT_EXPIRATION` is required at startup; use `24h` for the standard configuration.
- **Token Type:** Bearer Token
- **Extraction:** From `Authorization` header
- **Blacklist:** Tokens are revoked at logout and stored in the database; subsequent requests with a blacklisted token return `401 Unauthorized`

---

## API Endpoints

`GET /api` returns `200` with `{ "message": "Hello API" }`. The root `/`
serves a small HTML landing page; Swagger is at `/docs`.

### Projects, tasks and bookmarks

All endpoints below require `Authorization: Bearer <access_token>` and are scoped to the authenticated user.

| Method | Route | Behavior |
| --- | --- | --- |
| GET/POST | `/api/projects` | List/create projects; `name` (or `title`) is required to create |
| GET/PUT/PATCH/DELETE | `/api/projects/:id` | Read/update/delete a project; deletion also removes its tasks |
| GET/POST | `/api/projects/:id/tasks` | List/create tasks in that project |
| GET/PUT/PATCH/DELETE | `/api/projects/:id/tasks/:taskId` | Read/update/delete a task in that project |
| GET/POST | `/api/tasks` | List all tasks (optional `?projectId=...`), or create with `projectId` and `title` (or `name`) |
| GET/PUT/PATCH/DELETE | `/api/tasks/:id` | Read/update/delete an owned task |
| GET/POST | `/api/bookmarks` | List/create bookmarks; `url` is required to create |
| GET/PUT/PATCH/DELETE | `/api/bookmarks/:id` | Read/update/delete an owned bookmark |

Resources return `id` and timestamps, not MongoDB's `_id` or `userId`. Optional project fields: `description`, `status`, `priority`, `color`, `icon`, `startDate`, `endDate`, `dueDate`, `archived`, `favorite`. Optional task fields: `description`, `status`, `priority`, `dueDate`, `assignedTo`, `assignee`, `assigneeId`, `completed`, `tags`. Optional bookmark fields: `title`, `name`, `description`, `category`, `folder`, `folderId`, `icon`, `favicon`, `favorite`, `tags`. A supplied `id` is accepted on creation. Deleting returns `{ "message": "..." }`.

### Users and refresh tokens

| Method | Route | Behavior |
| --- | --- | --- |
| POST | `/api/auth/refresh-token` | Public; send `{ "refreshToken": "..." }` (or `refresh_token`). Returns `access_token`, `refreshToken`, `refresh_token` and `user`. Old refresh tokens cannot be reused. |
| GET | `/api/users` | Authenticated; returns an array of public user fields |
| GET | `/api/users/paged` | Authenticated; accepts `page` and `limit` and returns `{ data, page, totalPages, totalItems }` |
| GET | `/api/users/:id` | Authenticated; returns `id`, `email`, `firstName`, `lastName`, `isActive` |
| DELETE | `/api/users/:id` | Authenticated; users can delete only their own account |

Register and login return both `refreshToken` and `refresh_token` in addition to the existing `access_token`. Passwords and FCM tokens are never included in directory responses.

### Chat and assistant

| Method | Route | Behavior |
| --- | --- | --- |
| POST | `/api/threads` | Create a thread with optional `title` (default `New chat`) |
| POST | `/api/messages` | Save a user message; send `threadId` and `content` (`text` or `message` also accepted). If `threadId` is omitted a thread is created. |
| POST | `/api/messages/:threadId` | Save a user message in the specified thread |
| GET | `/api/threads` | List owned threads |
| GET | `/api/threads/:id` | Get an owned thread |
| GET | `/api/messages/:threadId` | List an owned thread's messages chronologically |
| POST | `/api/chat/assistant` | Send `message`, `text` or `content` plus optional `threadId`; creates a thread if omitted, saves both messages, and returns `threadId`, `message`, `reply`, `response`, `intent`, `data`, `userMessage`, `botMessage` |
| WebSocket | `/api/chat` or `/api/chat/assistant` | Send JSON `{ "event": "message", "message": "...", "threadId": "..." }`; authenticate with a bearer header or `?token=<access_token>`. Replies are JSON with `event: "message"` and the same assistant fields. |

`POST /api/bot/intent` remains available for stateless intent detection. Other users' threads and messages return `404`.

### Commerce additions

| Method | Route | Behavior |
| --- | --- | --- |
| PUT | `/api/products/:id` | Public, like existing product mutations; accepts the full product fields and returns the updated product |
| DELETE | `/api/products/:id` | Public; returns `{ "message": "Product deleted successfully" }` |
| PUT | `/api/orders/:id/status` | Authenticated; send `{ "status": "pending" }` with `pending`, `confirmed`, `shipped`, `delivered` or `cancelled` |
| GET | `/api/orders/:orderId/invoice` | Authenticated; an invoice derived from the owned order |
| GET | `/api/invoices/:id` | Authenticated; `id` is the order ID and returns the same invoice |

An invoice returns `{ id, orderId, invoiceNumber, items, total, date, status }`; `id` and `invoiceNumber` are the order ID. Unknown or other users' orders/invoices return `404`.

### 🔐 Authentication & User Management

#### Register User
```
POST /api/auth/register
Content-Type: application/json

Body:
{
  "email": "user@example.com",
  "password": "password123",  // min 6 characters
  "firstName": "John",
  "lastName": "Doe"
}

Response: 201 Created
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### Login
```
POST /api/auth/login
Content-Type: application/json

Body:
{
  "email": "user@example.com",
  "password": "password123"
}

Response: 200 OK
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### Get Current User
```
GET /api/auth/me
Authorization: Bearer <token>

Response: 200 OK
{
  "user": {
    "userId": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

Unlike `/api/profile`, this endpoint returns a wrapper and calls the ID
`userId`, not `id`.

#### Logout
```
POST /api/auth/logout
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Logged out successfully"
}

Note: The token is added to a blacklist in the database and becomes invalid immediately.
```

#### Change Password
```
POST /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "password": "newPassword123"  // min 6 characters (the new password)
}

Response: 200 OK
{
  "message": "Password changed successfully"
}
```

#### Forgot Password
```
POST /api/auth/forgot-password
Content-Type: application/json

Body:
{
  "email": "user@example.com"
}

Response: 200 OK
{
  "message": "Password reset token generated successfully",
  "resetToken": "development-only-token"
}
```

If the email does not exist, the response is still `200` with
`{ "message": "If the email exists, a reset token has been generated" }`.
`resetToken` is only returned outside production; production does not send an
email or expose the token. Email delivery is pending.

#### Reset Password
```
POST /api/auth/reset-password
Content-Type: application/json

Body:
{
  "token": "<reset-token>",
  "newPassword": "newSecurePass123"  // min 6 characters
}

Response: 200 OK
{
  "message": "Password reset successfully"
}
```

#### Update FCM Token (for push notifications)
```
PATCH /api/users/fcm-token
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "fcmToken": "firebase-cloud-messaging-token"
}

Response: 200 OK
{
  "message": "FCM token updated successfully"
}
```

---

### 👤 Profile

**Authentication Required** ✅

#### Get Profile
```
GET /api/profile
Authorization: Bearer <token>

Response: 200 OK
{
  "id": "507f1f77bcf86cd799439011",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe"
}
```

#### Update Profile
```
PUT /api/profile
Authorization: Bearer <token>
Content-Type: application/json

Body (all fields optional):
{
  "firstName": "Jane",
  "lastName": "Smith"
}

Response: 200 OK
{
  "id": "...",
  "email": "user@example.com",
  "firstName": "Jane",
  "lastName": "Smith"
}
```

#### Change Profile Password
```
PUT /api/profile/password
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "currentPassword": "oldPassword123",
  "newPassword": "newSecurePass123"  // min 6 characters
}

Response: 200 OK
{
  "message": "Password changed successfully"
}
```

---

### 👥 Employee Management

All employee endpoints are **PUBLIC** (no authentication required).

The controller accepts partial data, but creation requires `id`, `firstName`,
`lastName` and `email` in the schema. `id` and `email` are unique; `:id` uses
the custom `id`, not MongoDB `_id`.

#### Create Employee
```
POST /api/employees
Content-Type: application/json

Body (id, firstName, lastName and email required):
{
  "id": "EMP001",
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "salary": 75000,
  "age": 30
}

Response: 201 Created
{
  "_id": "507f1f77bcf86cd799439011",
  "id": "EMP001",
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "salary": 75000,
  ...
}
```

#### Get All Employees
```
GET /api/employees

Response: 200 OK
{ "data": [...], "page": 1, "totalPages": 1, "totalItems": 1 }
```

Pagination defaults: `page=1`, `limit=20`.

#### Get Employee by ID
```
GET /api/employees/:id

Response: 200 OK
{...}
```

#### Update Employee
```
PUT /api/employees/:id
Content-Type: application/json

Body (partial Employee fields):
{
  "salary": 85000
}

Response: 200 OK
{...}
```

#### Delete Employee
```
DELETE /api/employees/:id

Response: 200 OK
```

---

### 🎮 Games (Real-time Scores via SSE)

#### Start Score Stream (Server-Sent Events)
```
GET /api/games/scores
Accept: text/event-stream

Response: Stream of events every 2 seconds
data: {"game":{"lakers":5,"denver":3}}

data: {"game":{"lakers":8,"denver":7}}

...
```

#### Stop Score Stream
```
POST /api/games/stop

Response: 200 OK
```

---

### 💬 Threads & Messages

**Authentication Required** ✅

#### Get All Threads (for current user)
```
GET /api/threads
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "_id": "...",
    "userId": "...",
    "title": "...",
    "isActive": true,
    "lastMessageAt": "2024-01-01T00:00:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Get Messages by Thread ID
```
GET /api/messages/:threadId
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "_id": "...",
    "threadId": "...",
    "userId": "...",
    "content": "Hello",
    "sender": "user",
    "metadata": null,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

The only HTTP routes are `GET /api/threads` and `GET /api/messages/:threadId`.
There are no public thread/message creation routes. The message read route
checks JWT authentication but does not currently check thread ownership.

---

### 🤖 Bot (Intent Detection)

**Authentication Required** ✅

#### Process Bot Intent
```
POST /api/bot/intent
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "text": "What is the weather today?"
}

Response: 200 OK
{
  "intent": "weather",   // "weather" | "currency" | "joke" | "unknown"
  "response": "I detected you're asking about weather. The current weather in your area is sunny with a temperature of 72°F.",
  "data": {...}          // optional extra data depending on intent
}
```

Bot intent matching and weather/currency/joke data are static examples; no
external provider is integrated.

---

### 💪 Exercises

**All exercise endpoints require authentication** ✅

#### Get Available Exercises
```
GET /api/exercises/available
Authorization: Bearer <token>
Query Parameters (optional):
  - category: string ("Cardio" | "Strength" | "Flexibility" | "HIIT" | "Other")
  - difficulty: string ("Beginner" | "Intermediate" | "Advanced")

Response: 200 OK
[
  {
    "id": "...",
    "name": "Push-ups",
    "duration": 30,
    "calories": 50,
    "category": "Strength",
    "difficulty": "Beginner",
    "userId": null
  }
]
```

#### Create Available Exercise
```
POST /api/exercises/available
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "name": "Squats",
  "duration": 30,
  "calories": 60,
  "category": "Strength",      // optional: "Cardio"|"Strength"|"Flexibility"|"HIIT"|"Other"
  "difficulty": "Beginner"     // optional: "Beginner"|"Intermediate"|"Advanced"
}

Response: 201 Created
{...exercise object...}
```

#### Delete Available Exercise
```
DELETE /api/exercises/available/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Exercise deleted successfully"
}
```

#### Add Finished Exercise
```
POST /api/exercises/finished
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "name": "Morning Run",
  "duration": 30,              // minutes
  "calories": 200,
  "date": "2024-01-01T00:00:00.000Z",
  "state": "completed"        // "completed" | "cancelled"
}

Response: 201 Created
{...finished exercise object...}
```

#### Get User's Finished Exercises
```
GET /api/exercises/finished
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "...",
    "name": "Morning Run",
    "duration": 30,
    "calories": 200,
    "date": "2024-01-01T00:00:00.000Z",
    "state": "completed",
    "userId": "..."
  }
]
```

#### Get Finished Exercise Stats
```
GET /api/exercises/finished/stats
Authorization: Bearer <token>

Response: 200 OK
{
  "totalSessions": 15,
  "totalCalories": 3200,
  "totalDuration": 450,
  "streakDays": 5,
  "completionRate": 93
}
```

Completion rate is a percentage, not a fraction.

#### Get Finished Exercises Summary
```
GET /api/exercises/finished/summary
Authorization: Bearer <token>
Query Parameters (optional):
  - groupBy: "week" | "month"  (default: "week")

Response: 200 OK
[
  {
    "period": "2024-W01",
    "totalSessions": 5,
    "totalCalories": 800,
    "totalDuration": 150
  }
]
```

#### Update Finished Exercise
```
PUT /api/exercises/finished/:id
Authorization: Bearer <token>
Content-Type: application/json

Body (all fields optional):
{
  "name": "Evening Run",
  "duration": 35,
  "calories": 230,
  "state": "completed"
}

Response: 200 OK
{...updated exercise object...}
```

#### Delete Finished Exercise
```
DELETE /api/exercises/finished/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Exercise record deleted successfully"
}
```

---

### 🏋️ Workout Plans

**Authentication Required** ✅

#### List Workout Plans
```
GET /api/workout-plans
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "...",
    "userId": "...",
    "name": "Morning Routine",
    "exerciseIds": ["...", "..."],
    "isTemplate": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Create Workout Plan
```
POST /api/workout-plans
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "name": "Morning Routine",
  "exerciseIds": ["507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012"],
  "isTemplate": false   // optional, default false
}

Response: 201 Created
{...workout plan object...}
```

#### Update Workout Plan
```
PUT /api/workout-plans/:id
Authorization: Bearer <token>
Content-Type: application/json

Body (all fields optional):
{
  "name": "Updated Routine",
  "exerciseIds": ["..."],
  "isTemplate": true
}

Response: 200 OK
{...updated workout plan object...}
```

#### Delete Workout Plan
```
DELETE /api/workout-plans/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Workout plan deleted successfully"
}
```

---

### 🎯 Goals

**Authentication Required** ✅

Fitness goals are scoped to the authenticated user. `GET /api/goals/current`
returns an array of active goals whose date ranges include now; it returns `200 OK`
with `[]` if none are set. The legacy weekly-goal payload remains supported.

#### Create / Set a Goal
```
POST /api/goals
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "type": "workout_frequency",
  "title": "4 Workouts This Week",
  "description": "Optional description",
  "targetValue": 4,
  "currentValue": 2,
  "unit": "workouts",
  "startDate": "2026-12-21T00:00:00.000Z",
  "targetDate": "2026-12-27T23:59:59.000Z",
  "status": "active"
}

Response: 201 Created
{
  "id": "507f1f77bcf86cd799439011",
  "type": "workout_frequency",
  "title": "4 Workouts This Week",
  "description": "Optional description",
  "targetValue": 4,
  "currentValue": 2,
  "unit": "workouts",
  "startDate": "2026-12-21T00:00:00.000Z",
  "targetDate": "2026-12-27T23:59:59.000Z",
  "status": "active",
  "createdAt": "2026-12-21T00:00:00.000Z",
  "updatedAt": "2026-12-21T00:00:00.000Z"
}
```

Types: `weight`, `steps`, `calories`, `workout_frequency`, `custom`.
Statuses: `active`, `completed`, `abandoned`. Defaults are `custom`,
`Untitled Goal`, target `1`, current `0`, unit `units`, `active`, and the
current week's date range. The legacy payload
`{ "targetSessions": 5, "targetCalories": 2000, "targetMinutes": 300 }`
still upserts a single goal for the current week and includes the legacy
`weekStart`, `targetSessions`, `targetCalories`, `targetMinutes`, and `progress`
fields alongside the frontend goal fields.

#### Get Current Goals
```
GET /api/goals/current
Authorization: Bearer <token>

Response: 200 OK
[]  // no active goals
```

When goals exist, this endpoint returns an array of goal objects as shown above.

| Method | Endpoint | Request / response |
| :--- | :--- | :--- |
| GET | `/api/goals` | `200`: `{ content, totalElements, totalPages, size, number, pageable, sort, first, last, numberOfElements, empty }`; `page` is zero-based and defaults to `0`, `size` defaults to `20` (`limit` is also accepted); optional `type`, `status`, and `sort` (e.g. `createdAt,desc`) |
| GET | `/api/goals/:id` | `200`: goal; `404`: not found |
| PUT | `/api/goals/:id` | Partial goal; `200`: updated goal; `404`: not found |
| PATCH | `/api/goals/:id/progress` | `{ "currentValue": 3 }`; `200`: updated goal |
| DELETE | `/api/goals/:id` | `200`: `{ "message": "Goal deleted successfully" }` |

---

### 🏠 Home Dashboard

#### Get Dashboard Data (PUBLIC)
```
GET /api/home

Response: 200 OK
{
  "featuredProducts": [
    { "id": "507f1f77bcf86cd799439011", "name": "Wireless Headphones", "title": "Wireless Headphones" }
  ],
  "popularCategories": [
    { "id": "electronics", "name": "electronics" }
  ],
  "bannerImages": []
}
```

Featured products are returned from the e-commerce catalog. Popular categories
are the distinct product category values, with the category value used as both
ID and name. Banner images are empty because no banner data source is configured.
When the catalog is empty, all three arrays are empty.

---

### 📝 Notes & Folders

All endpoints require `Authorization: Bearer <token>` and only return or modify
the authenticated user's data. Note and folder IDs are strings; the server
generates IDs if omitted. Dates are ISO 8601 strings.

| Method | Endpoint | Request / response |
| :--- | :--- | :--- |
| GET | `/api/notes` | `200`: array of notes, including soft-deleted notes; `[]` when empty |
| GET | `/api/notes/:id` | `200`: note; `404`: not found |
| POST | `/api/notes` | Partial note; `201`: created note |
| PUT | `/api/notes/:id` | Partial note; `200`: updated note |
| PATCH | `/api/notes/:id` | Partial note; `200`: updated note |
| DELETE | `/api/notes/:id` | `200`: permanently deletes the note |
| GET | `/api/folders` | `200`: array of folders, ordered by `order`; `[]` when empty |
| POST | `/api/folders` | Partial folder; `201`: created folder |
| PUT | `/api/folders/:id` | Partial folder; `200`: updated folder |
| DELETE | `/api/folders/:id` | `200`: deletes the folder and removes its ID from its owner's notes |

```json
{
  "id": "generated-id",
  "title": "Ui Tasks",
  "content": "Note body text",
  "createdAt": "2026-05-17T10:00:00.000Z",
  "updatedAt": "2026-05-17T10:00:00.000Z",
  "color": "#fef3c7",
  "folderId": "optional-folder-id",
  "favorite": false,
  "deleted": false,
  "deletedAt": null,
  "isChecklist": false,
  "checklistItems": [
    { "id": "item-1", "text": "Checklist item text", "checked": false, "order": 0 }
  ]
}
```

Note defaults: `title: "Untitled"`, `content: ""`, `color: "#fef3c7"`,
`favorite: false`, `deleted: false`, `deletedAt: null`, `isChecklist: false`,
and `checklistItems: []`. Setting `deleted: true` records `deletedAt` unless
one is supplied; setting `deleted: false` clears it. Set `folderId` to `null`
to remove a note from a folder; an empty PUT also removes it for compatibility
with clients that omit an undefined folder ID. An empty PATCH does not change
the folder.

Folder response: `{ "id": "generated-id", "name": "Work", "icon": "folder",
"color": "#fef3c7", "order": 0, "createdAt": "2026-05-17T10:00:00.000Z" }`.
Folder defaults: `name: "Untitled"`, `icon: "folder"`, `color: "#fef3c7"`,
`order: 0`. Duplicate supplied IDs return `409`; invalid input returns `400`.

---

### 🛍️ E-commerce - Products

#### Get All Products (PUBLIC)
```
GET /api/products?page=1&limit=20

Response: 200 OK
{ "data": [...], "page": 1, "totalPages": 0, "totalItems": 0 }
```

#### Get Products Grouped by Category (PUBLIC)
```
GET /api/products/categorized

Response: 200 OK
{
  "cameras": [...],
  "products": [...],
  "shirts": [...],
  "smartphones": [...],
  "watches": [...]
}
```

#### Search Products (PUBLIC)
```
GET /api/products/search?q=phone

Response: 200 OK
[
  {
    "id": "...",
    "name": "iPhone 15",
    "title": "Latest iPhone model",
    "price": "999.99",
    "image": "https://...",
    "category": "smartphones"
  }
]
```

#### Get Products by Category (PUBLIC)
```
GET /api/products/category/:category
Example: GET /api/products/category/smartphones

Response: 200 OK
[...]
```

#### Get Product by ID (PUBLIC)
```
GET /api/products/:id

Response: 200 OK
{
  "id": "...",
  "name": "iPhone 15",
  "title": "Latest iPhone model",
  "price": "999.99",
  "image": "https://...",
  "category": "smartphones"
}
```

#### Create Product (PUBLIC)
```
POST /api/products
Content-Type: application/json

Body:
{
  "name": "iPhone 15",
  "title": "Latest iPhone model",
  "price": "999.99",
  "image": "https://example.com/iphone15.jpg",
  "category": "smartphones"
}

Response: 201 Created
```

---

### 🛒 Cart Management

**Authentication Required** ✅

#### Get Cart Items
```
GET /api/cart
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "...",
    "productId": "...",
    "quantity": 2,
    "userId": "...",
    "product": {
      "id": "...",
      "name": "iPhone 15",
      "image": "https://...",
      "price": "999.99",
      "title": "Latest iPhone",
      "category": "smartphones"
    }
  }
]
```

#### Get Cart Summary
```
GET /api/cart/summary
Authorization: Bearer <token>

Response: 200 OK
{
  "itemsCount": 3,
  "subTotal": 2599.97,
  "tax": 467.99,
  "delivery": 50,
  "grandTotal": 3117.96
}
```

Tax is 18% of subtotal; delivery is 50 if subtotal is positive, otherwise 0.
Amounts are rounded to two decimals.

#### Add Item to Cart
```
POST /api/cart
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "productId": "507f1f77bcf86cd799439011",
  "quantity": 2
}

Response: 201 Created
{
  "message": "Item added to cart successfully",
  "cartItemId": "..."
}
```

#### Update Cart Item Quantity
```
PATCH /api/cart/:id
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "quantity": 5
}

Response: 200 OK
{
  "message": "Cart item updated successfully"
}
```

#### Remove Item from Cart
```
DELETE /api/cart/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Cart item removed successfully"
}
```

#### Clear Cart
```
DELETE /api/cart
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Cart cleared successfully"
}
```

---

### 📦 Orders

**Authentication Required** ✅

#### Create Order
```
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "items": [
    {
      "productId": "...",
      "quantity": 2,
      "price": "999.99",
      "name": "iPhone 15",
      "image": "https://..."
    }
  ],
  "total": 2409.98
}

Response: 201 Created
{
  "message": "Order placed successfully",
  "orderId": "..."
}
```

#### Preview Order (Calculate totals before placing order)
```
POST /api/orders/preview
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "items": [
    {
      "productId": "...",
      "quantity": 2,
      "price": "999.99",
      "name": "iPhone 15",
      "image": "https://..."
    }
  ]
}

Response: 200 OK
{
  "items": [...],
  "subTotal": 1999.98,
  "tax": 360,
  "delivery": 50,
  "grandTotal": 2409.98
}
```

Preview calculates from supplied item prices and quantities. The order create
endpoint stores the submitted `total`; it does not recalculate or validate it
against product prices, and it clears the cart after saving.

#### Get All Orders
```
GET /api/orders?page=1&limit=20
Authorization: Bearer <token>

Response: 200 OK
{
  "data": [
    { "id": "...", "items": [...], "total": 2409.98, "date": "2024-01-01T00:00:00.000Z", "status": "pending" }
  ],
  "page": 1, "totalPages": 1, "totalItems": 1
}
```

#### Get Order by ID
```
GET /api/orders/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "id": "...",
  "items": [...],
  "total": 2409.98,
  "date": "2024-01-01T00:00:00.000Z",
  "status": "pending"
}
```

---

### 📍 Addresses

**Authentication Required** ✅

#### Create Address
```
POST /api/addresses
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "fullName": "John Doe",
  "phone": "+1-555-0100",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",   // optional
  "city": "New York",
  "state": "NY",
  "pincode": "10001",
  "country": "USA",
  "isDefault": true           // optional, default false
}

Response: 201 Created
{
  "id": "...",
  "fullName": "John Doe",
  "phone": "+1-555-0100",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "pincode": "10001",
  "country": "USA",
  "isDefault": true,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Get All Addresses
```
GET /api/addresses
Authorization: Bearer <token>

Response: 200 OK
[...]
```

#### Get Address by ID
```
GET /api/addresses/:id
Authorization: Bearer <token>

Response: 200 OK
{...}
```

#### Update Address
```
PUT /api/addresses/:id
Authorization: Bearer <token>
Content-Type: application/json

Body (all fields optional):
{
  "fullName": "Jane Doe",
  "addressLine1": "456 Oak Ave",
  "city": "Los Angeles",
  "state": "CA",
  "pincode": "90001",
  "country": "USA",
  "isDefault": false
}

Response: 200 OK
{...updated address object...}
```

#### Delete Address
```
DELETE /api/addresses/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Address deleted successfully"
}
```

---

### 🍳 Recipe Management

Recipe CRUD is **PUBLIC** (no authentication required). Recipe creation can
optionally use a bearer token to populate `authorId` when omitted. Favorites,
rating writes and comment writes are protected; ratings/comments reads are public.

#### Get All Recipes (with Pagination, Search, Filtering)
```
GET /api/recipes
Query Parameters (all optional):
  - page: number (default: 1)
  - limit: number (default: 10)
  - search: string (searches in title and description)
  - category: string (filter by category name)
  - difficulty: string ("easy" | "medium" | "hard")
  - authorId: string (filter by author)

Example: GET /api/recipes?page=1&limit=10&search=pasta&difficulty=easy

Response: 200 OK
{
  "data": [
    {
      "id": "...",
      "title": "Classic Pasta Carbonara",
      "description": "Traditional Italian pasta dish",
      "ingredients": [
        {
          "name": "Spaghetti",
          "quantity": 400,
          "unit": "g"
        },
        {
          "name": "Eggs",
          "quantity": 4,
          "unit": "pieces"
        }
      ],
      "instructions": ["Boil pasta in salted water.", "Mix eggs with cheese..."],
      "cookingTime": 45,
      "servings": 4,
      "difficulty": "easy",
      "category": "Italian",
      "imageUrl": "/uploads/recipes/abc-123.jpg",
      "authorId": "...",
      "averageRating": 4.5,
      "totalRatings": 12,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "page": 1,
  "totalPages": 5,
  "totalItems": 45
}
```

#### Get Recipe by ID
```
GET /api/recipes/:id

Response: 200 OK
{
  "id": "...",
  "title": "Classic Pasta Carbonara",
  "description": "Traditional Italian pasta dish",
  "ingredients": [...],
  "instructions": ["Step 1...", "Step 2..."],
  "cookingTime": 45,
  "servings": 4,
  "difficulty": "easy",
  "category": "Italian",
  "imageUrl": "/uploads/recipes/abc-123.jpg",
  "authorId": "...",
  "averageRating": 4.5,
  "totalRatings": 12,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### Create Recipe (PUBLIC)
```
POST /api/recipes
Content-Type: application/json

Minimal body (also accepted by PUT and PATCH):
{
  "title": "Idli",
  "description": "Breakfast",
  "ingredients": ["Rice", "sambar", "chetney"]
}

Detailed body (all fields other than title are optional):
{
  "title": "Classic Pasta Carbonara",
  "description": "Traditional Italian pasta dish",
  "ingredients": [
    {
      "name": "Spaghetti",
      "quantity": 400,
      "unit": "g"
    },
    {
      "name": "Eggs",
      "quantity": 4,
      "unit": "pieces"
    }
  ],
  "instructions": [
    "Boil pasta in salted water.",
    "Mix eggs with grated cheese.",
    "Combine everything off heat."
  ],
  "cookingTime": 45,
  "servings": 4,
  "difficulty": "easy",
  "category": "Italian",
  "authorId": "507f1f77bcf86cd799439011",
  "imageUrl": "/uploads/recipes/abc-123.jpg"   // optional
}

Response: 201 Created
{...recipe object...}
```

Ingredients can be strings or structured `{ "name", "quantity", "unit" }`
objects; the supplied format is preserved. Instructions can be a string or an
array of strings. Omitted ingredients and instructions default to `[]`;
`difficulty` defaults to `easy`. Omitted cooking time, servings and category
are left unset rather than invented. `authorId` is optional; when a bearer token
is supplied and no author ID is provided, the authenticated user ID is used.
The response includes both `id` and `_id`.

#### Update Recipe (PUBLIC)
```
PUT /api/recipes/:id
PATCH /api/recipes/:id
Content-Type: application/json

Body (all fields optional):
{
  "title": "Updated Classic Pasta Carbonara",
  "cookingTime": 40,
  "servings": 6
}

Response: 200 OK
{...updated recipe object...}
```

#### Delete Recipe (PUBLIC)
```
DELETE /api/recipes/:id

Response: 200 OK
{...deleted recipe object...}
```

---

### ❤️ Recipe Favorites

**Authentication Required** ✅

#### Add Recipe to Favorites
```
POST /api/recipes/:id/favorite
Authorization: Bearer <token>

Response: 201 Created
{
  "_id": "...",
  "userId": "...",
  "recipeId": "...",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Remove Recipe from Favorites
```
DELETE /api/recipes/:id/favorite
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Recipe removed from favorites"
}
```

#### Get User's Favorite Recipes
```
GET /api/users/me/favorites
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "favoriteId": "...",
    "recipe": {
      "id": "...",
      "title": "Classic Pasta Carbonara",
      "description": "...",
      "imageUrl": "...",
      "difficulty": "easy",
      "cookingTime": 45
    },
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### ⭐ Recipe Ratings

#### Rate / Update a Recipe Rating (PROTECTED)
```
POST /api/recipes/:id/rate
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "rating": 5   // integer 1–5
}

Response: 201 Created
{
  "_id": "...",
  "userId": "...",
  "recipeId": "...",
  "rating": 5,
  "createdAt": "2024-01-01T00:00:00.000Z"
}

Note: If the user has already rated this recipe, the existing rating is updated (upsert).
```

#### Get All Ratings for a Recipe (PUBLIC)
```
GET /api/recipes/:id/ratings

Response: 200 OK
{
  "averageRating": 4.5,
  "totalRatings": 12,
  "ratings": [...]
}
```

---

### 💬 Recipe Comments

#### Add Comment to Recipe (PROTECTED)
```
POST /api/recipes/:id/comments
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "text": "This recipe is amazing! Made it last night."  // max 1000 characters
}

Response: 201 Created
{
  "_id": "...",
  "recipeId": "...",
  "userId": "...",
  "text": "This recipe is amazing! Made it last night.",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Get Comments for a Recipe (PUBLIC)
```
GET /api/recipes/:id/comments

Response: 200 OK
{
  "totalComments": 3,
  "comments": [
    {
      "id": "...",
      "recipeId": "...",
      "userId": "...",
      "text": "This recipe is amazing!",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### Delete Comment (PROTECTED - Author Only)
```
DELETE /api/comments/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Comment deleted successfully"
}

Note: Only the comment author can delete their own comments.
Returns 403 Forbidden if attempting to delete another user's comment.
```

---

### 📸 Image Uploads

No authentication required.

#### Upload Recipe Image
```
POST /api/uploads/recipe-image
Content-Type: multipart/form-data

Form Data:
  - file: File (max 5 MB, types: image/jpeg, image/jpg, image/png, image/gif, image/webp)

Response: 200 OK
{
  "url": "/uploads/recipes/abc-123-uuid.jpg"
}

Errors:
- 400 Bad Request: "No file uploaded"
- 400 Bad Request: "Only image files are allowed (jpeg, jpg, png, gif, webp)"
- 413 Payload Too Large: File too large (> 5 MB)
```

**Note:** Recipe images are stored in `./uploads/recipes/` and served as static files at `/uploads/recipes/<filename>`.

#### Upload Meal Image
```
POST /api/uploads/images
Content-Type: multipart/form-data

Form Data:
  - image: File (max 5 MB, types: image/jpeg, image/jpg, image/png, image/gif, image/webp)

Response: 200 OK
{
  "url": "/uploads/images/abc-123-uuid.jpg"
}
```

**Note:** Meal images are stored in `./uploads/images/` and served at `/uploads/images/<filename>`.

---

### 🛒 Shopping Lists

**Authentication Required** ✅

#### Get User's Shopping List
```
GET /api/shopping-list
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "...",
    "userId": "...",
    "name": "Spaghetti",
    "quantity": 400,
    "unit": "g",
    "checked": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "...",
    "userId": "...",
    "name": "Eggs",
    "quantity": 12,
    "unit": "pieces",
    "checked": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Add Item to Shopping List
```
POST /api/shopping-list
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "name": "Parmesan Cheese",
  "quantity": 200,
  "unit": "g",
  "checked": false   // optional, default false
}

Response: 201 Created
{
  "_id": "...",
  "userId": "...",
  "name": "Parmesan Cheese",
  "quantity": 200,
  "unit": "g",
  "checked": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### Update Shopping List Item
```
PUT /api/shopping-list/:id
Authorization: Bearer <token>
Content-Type: application/json

Body (all fields optional):
{
  "name": "Fresh Parmesan Cheese",
  "quantity": 250,
  "unit": "g",
  "checked": true
}

Response: 200 OK
{...updated item...}
```

#### Delete Shopping List Item
```
DELETE /api/shopping-list/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Shopping list item deleted successfully"
}
```

#### Get Shopping List Stats
```
GET /api/shopping-list/stats
Authorization: Bearer <token>

Response: 200 OK
{
  "total": 10,
  "checked": 3,
  "unchecked": 7
}
```

#### Clear All Checked Items
```
DELETE /api/shopping-list
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Checked items cleared successfully",
  "deletedCount": 3
}
```

---

### 🏷️ Recipe Categories

All category endpoints are **PUBLIC**.

#### Get All Categories
```
GET /api/recipe-categories

Response: 200 OK
[
  {
    "id": "...",
    "name": "Italian",
    "icon": "🇮🇹",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "...",
    "name": "Mexican",
    "icon": "🌮",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]

Note: Categories are sorted alphabetically by name.
```

#### Create Category
```
POST /api/recipe-categories
Content-Type: application/json

Body:
{
  "name": "Japanese",
  "icon": "🍣"
}

Response: 201 Created
{
  "_id": "...",
  "name": "Japanese",
  "icon": "🍣",
  "createdAt": "2024-01-01T00:00:00.000Z"
}

Errors:
- 409 Conflict: `Category "Japanese" already exists` (if duplicate name)
```

#### Delete Category
```
DELETE /api/recipe-categories/:id

Response: 200 OK
{
  "message": "Category deleted successfully"
}
```

---

### 🍽️ Meals

All meal endpoints are **PUBLIC** (no authentication required).

#### Get All Meals
```
GET /api/meals

Response: 200 OK
[
  {
    "_id": "...",
    "title": "Spaghetti Bolognese",
    "slug": "spaghetti-bolognese",
    "image": "/uploads/images/uuid.jpg",
    "summary": "A classic Italian pasta dish...",
    "instructions": "Step 1...",
    "creator": "Chef John",
    "creator_email": "john@example.com",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Get Meal by Slug
```
GET /api/meals/:slug
Example: GET /api/meals/spaghetti-bolognese

Response: 200 OK
{
  "_id": "...",
  "title": "Spaghetti Bolognese",
  "slug": "spaghetti-bolognese",
  "image": "/uploads/images/uuid.jpg",
  "summary": "A classic Italian pasta dish...",
  "instructions": "Step 1...",
  "creator": "Chef John",
  "creator_email": "john@example.com",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Create Meal
```
POST /api/meals
Content-Type: application/json

Body:
{
  "name": "Chef John",
  "email": "john@example.com",
  "title": "Spaghetti Bolognese",
  "summary": "A classic Italian pasta dish with rich meat sauce.",
  "instructions": "1. Brown meat. 2. Add tomato sauce. 3. Serve over pasta.",
  "image": "/uploads/images/uuid.jpg"
}

Response: 201 Created
{...meal object...}
```

Meal list/detail return MongoDB `_id` (not `id`); create uses Mongoose's
default serialized `_id`. The service maps `name` to `creator` and `email`
to `creator_email`.

---

## curl Examples

### Register a new user
```bash
curl -s -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"password123","firstName":"John","lastName":"Doe"}'
```

### Login and capture the token
```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"password123"}' \
  | jq -r '.access_token')
echo "Token: $TOKEN"
```

### Make a protected request (get current user)
```bash
curl -s http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### Logout (blacklist the token)
```bash
curl -s -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

### Subscribe to live game scores (SSE)
```bash
curl -N http://localhost:3000/api/games/scores \
  -H 'Accept: text/event-stream'
# Outputs a new score line every ~2 seconds:
# data: {"game":{"lakers":3,"denver":2}}
# data: {"game":{"lakers":5,"denver":6}}
# ...
# Press Ctrl+C to stop
```

### Stop the score stream
```bash
curl -s -X POST http://localhost:3000/api/games/stop
```

### Upload a recipe image
```bash
curl -s -X POST http://localhost:3000/api/uploads/recipe-image \
  -F 'file=@/path/to/image.jpg'
```

---

## Frontend Integration Guide

### 1. Authentication Setup

#### Install HTTP Client (if using React/Vue/Angular)

**For React:**
```bash
npm install axios
```

**For Angular:**
```bash
# HttpClient is built-in, just import it
```

#### Create Authentication Service

**React Example (axios):**

```javascript
// services/authService.js
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor to handle 401 (token expired/invalid)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authService = {
  // Register
  register: async (email, password, firstName, lastName) => {
    const response = await apiClient.post('/auth/register', {
      email,
      password,
      firstName,
      lastName,
    });
    // Save token
    localStorage.setItem('access_token', response.data.access_token);
    return response.data;
  },

  // Login
  login: async (email, password) => {
    const response = await apiClient.post('/auth/login', {
      email,
      password,
    });
    // Save token
    localStorage.setItem('access_token', response.data.access_token);
    return response.data;
  },

  // Logout
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
  },

  // Get current user
  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data.user;
  },

  // Check if authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};

export default apiClient;
```

**Angular Example (HttpClient):**

```typescript
// services/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

const API_BASE_URL = 'http://localhost:3000/api';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(private http: HttpClient) {}

  register(email: string, password: string, firstName: string, lastName: string): Observable<any> {
    return this.http.post(`${API_BASE_URL}/auth/register`, {
      email,
      password,
      firstName,
      lastName
    }).pipe(
      tap((response: any) => {
        localStorage.setItem('access_token', response.access_token);
      })
    );
  }

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${API_BASE_URL}/auth/login`, {
      email,
      password
    }).pipe(
      tap((response: any) => {
        localStorage.setItem('access_token', response.access_token);
      })
    );
  }

  logout(): Observable<any> {
    const token = localStorage.getItem('access_token');
    return this.http.post(`${API_BASE_URL}/auth/logout`, {}, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    }).pipe(
      tap(() => {
        localStorage.removeItem('access_token');
      })
    );
  }

  getCurrentUser(): Observable<any> {
    const token = localStorage.getItem('access_token');
    return this.http.get(`${API_BASE_URL}/auth/me`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }
}

// Create HTTP Interceptor for automatic token injection
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<any> {
    const token = localStorage.getItem('access_token');
    
    if (token) {
      const cloned = req.clone({
        headers: req.headers.set('Authorization', `Bearer ${token}`)
      });
      return next.handle(cloned);
    }
    
    return next.handle(req);
  }
}
```

### 2. API Service Examples

#### Products Service

```javascript
// services/productService.js
import apiClient from './authService';

export const productService = {
  // Get all products
  getAllProducts: async () => {
    const response = await apiClient.get('/products');
    return response.data;
  },

  // Search products
  searchProducts: async (query) => {
    const response = await apiClient.get(`/products/search?q=${query}`);
    return response.data;
  },

  // Get products by category
  getProductsByCategory: async (category) => {
    const response = await apiClient.get(`/products/category/${category}`);
    return response.data;
  },

  // Get product by ID
  getProductById: async (id) => {
    const response = await apiClient.get(`/products/${id}`);
    return response.data;
  },
};
```

#### Cart Service

```javascript
// services/cartService.js
import apiClient from './authService';

export const cartService = {
  // Get cart items
  getCart: async () => {
    const response = await apiClient.get('/cart');
    return response.data;
  },

  // Get cart summary
  getCartSummary: async () => {
    const response = await apiClient.get('/cart/summary');
    return response.data;
  },

  // Add to cart
  addToCart: async (productId, quantity) => {
    const response = await apiClient.post('/cart', {
      productId,
      quantity,
    });
    return response.data;
  },

  // Update cart item
  updateCartItem: async (cartItemId, quantity) => {
    const response = await apiClient.patch(`/cart/${cartItemId}`, {
      quantity,
    });
    return response.data;
  },

  // Remove from cart
  removeFromCart: async (cartItemId) => {
    const response = await apiClient.delete(`/cart/${cartItemId}`);
    return response.data;
  },

  // Clear cart
  clearCart: async () => {
    const response = await apiClient.delete('/cart');
    return response.data;
  },
};
```

#### Order Service

```javascript
// services/orderService.js
import apiClient from './authService';

export const orderService = {
  // Create order
  createOrder: async (items, total) => {
    const response = await apiClient.post('/orders', {
      items,
      total,
    });
    return response.data;
  },

  // Preview order
  previewOrder: async (items) => {
    const response = await apiClient.post('/orders/preview', {
      items,
    });
    return response.data;
  },

  // Get all orders
  getOrders: async () => {
    const response = await apiClient.get('/orders');
    return response.data;
  },

  // Get order by ID
  getOrderById: async (orderId) => {
    const response = await apiClient.get(`/orders/${orderId}`);
    return response.data;
  },
};
```

#### Recipe Service

```javascript
// services/recipeService.js
import apiClient from './authService';

export const recipeService = {
  // Get all recipes with optional filters
  getRecipes: async (params = {}) => {
    const response = await apiClient.get('/recipes', { params });
    return response.data;
  },

  // Get recipe by ID
  getRecipeById: async (id) => {
    const response = await apiClient.get(`/recipes/${id}`);
    return response.data;
  },

  // Create recipe
  createRecipe: async (recipeData) => {
    const response = await apiClient.post('/recipes', recipeData);
    return response.data;
  },

  // Update recipe
  updateRecipe: async (id, updates) => {
    const response = await apiClient.put(`/recipes/${id}`, updates);
    return response.data;
  },

  // Delete recipe
  deleteRecipe: async (id) => {
    const response = await apiClient.delete(`/recipes/${id}`);
    return response.data;
  },

  // Upload recipe image (form field name: 'file')
  uploadRecipeImage: async (imageFile) => {
    const formData = new FormData();
    formData.append('file', imageFile);
    const response = await apiClient.post('/uploads/recipe-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};
```

#### Favorites Service

```javascript
// services/favoritesService.js
import apiClient from './authService';

export const favoritesService = {
  // Get user's favorites
  getFavorites: async () => {
    const response = await apiClient.get('/users/me/favorites');
    return response.data;
  },

  // Add to favorites
  addToFavorites: async (recipeId) => {
    const response = await apiClient.post(`/recipes/${recipeId}/favorite`);
    return response.data;
  },

  // Remove from favorites
  removeFromFavorites: async (recipeId) => {
    const response = await apiClient.delete(`/recipes/${recipeId}/favorite`);
    return response.data;
  },
};
```

#### Ratings Service

```javascript
// services/ratingsService.js
import apiClient from './authService';

export const ratingsService = {
  // Rate (or update rating for) a recipe
  rateRecipe: async (recipeId, rating) => {
    const response = await apiClient.post(`/recipes/${recipeId}/rate`, { rating });
    return response.data;
  },

  // Get all ratings for a recipe (public)
  getRecipeRatings: async (recipeId) => {
    const response = await apiClient.get(`/recipes/${recipeId}/ratings`);
    return response.data;
  },
};
```

#### Shopping List Service

```javascript
// services/shoppingListService.js
import apiClient from './authService';

export const shoppingListService = {
  // Get shopping list
  getShoppingList: async () => {
    const response = await apiClient.get('/shopping-list');
    return response.data;
  },

  // Add item
  addItem: async (itemData) => {
    const response = await apiClient.post('/shopping-list', itemData);
    return response.data;
  },

  // Update item (PUT, not PATCH)
  updateItem: async (id, updates) => {
    const response = await apiClient.put(`/shopping-list/${id}`, updates);
    return response.data;
  },

  // Delete item
  deleteItem: async (id) => {
    const response = await apiClient.delete(`/shopping-list/${id}`);
    return response.data;
  },

  // Get stats
  getStats: async () => {
    const response = await apiClient.get('/shopping-list/stats');
    return response.data;
  },

  // Clear all checked items (DELETE /shopping-list with no path segment)
  clearChecked: async () => {
    const response = await apiClient.delete('/shopping-list');
    return response.data;
  },
};
```

### 3. Real-time Game Scores (SSE)

```javascript
// Example: Consuming Server-Sent Events
const startGameScores = () => {
  const eventSource = new EventSource('http://localhost:3000/api/games/scores');

  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log('Scores:', data.game);
    // Update UI with scores
    // data.game.lakers
    // data.game.denver
  };

  eventSource.onerror = (error) => {
    console.error('SSE Error:', error);
    eventSource.close();
  };

  return eventSource;
};

const stopGameScores = async (eventSource) => {
  eventSource.close();
  await apiClient.post('/games/stop');
};

// Usage:
const eventSource = startGameScores();
// Later...
// stopGameScores(eventSource);
```

### 4. Protected Routes (Route Guards)

**React Example (with React Router):**

```javascript
// components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { authService } from '../services/authService';

const ProtectedRoute = ({ children }) => {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Usage in routes:
<Route path="/cart" element={
  <ProtectedRoute>
    <CartPage />
  </ProtectedRoute>
} />
```

**Angular Example (Route Guard):**

```typescript
// guards/auth.guard.ts
import { Injectable } from '@angular/core';
import { Router, CanActivate } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean {
    if (this.authService.isAuthenticated()) {
      return true;
    }
    this.router.navigate(['/login']);
    return false;
  }
}

// Usage in routes:
const routes: Routes = [
  {
    path: 'cart',
    component: CartComponent,
    canActivate: [AuthGuard]
  }
];
```

### 5. Environment Configuration

**Development:**
```javascript
// config/environment.js
export const environment = {
  apiUrl: 'http://localhost:3000/api',
  production: false,
};
```

**Production:**
```javascript
export const environment = {
  apiUrl: 'https://your-production-domain.com/api',
  production: true,
};
```

---

## Data Models

### User Schema
```typescript
{
  _id: ObjectId,
  email: string (unique),
  password: string (hashed with bcrypt),
  firstName: string,
  lastName: string,
  fcmToken?: string,
  isActive: boolean (default true),
  createdAt: Date,
  updatedAt: Date
}
```

### Employee Schema
```typescript
// Collection: employeesdata
{
  _id: ObjectId,
  id: string (unique),
  firstName: string,
  lastName: string,
  email: string (unique),
  employee_name?: string,
  employee_age?: number,
  employee_salary?: number,
  contactNumber?: string,
  age?: number,
  dob?: string,
  salary?: number,
  address?: string,
  S_No?: number,
  surname?: string,
  created_time: Date,  // timestamps use custom names
  updated_time: Date
}
```

### Product Schema
```typescript
{
  _id: ObjectId,
  name: string,
  title: string,
  price: string,
  image: string,
  category: string (e.g. 'cameras', 'products', 'shirts', 'smartphones', 'watches')
}
```

Products have no timestamps in the current schema.

### Cart Item Schema
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  productId: ObjectId (ref: Product),
  quantity: number,
  createdAt: Date
}
```

### Order Schema
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  items: [{
    productId: string,
    quantity: number,
    price: string,
    name: string,
    image: string
  }],
  total: number,
  status: string (default 'pending'; examples: 'confirmed', 'shipped', 'delivered'),
  date: Date
}
```

Order status updates are not exposed through a route; this is a stored field.

### Address Schema
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  fullName: string,
  phone: string,
  addressLine1: string,
  addressLine2?: string,
  city: string,
  state: string,
  pincode: string,
  country: string,
  isDefault: boolean,
  createdAt: Date
}
```

### AvailableExercise Schema
```typescript
// Collection: availableExercises
{
  _id: ObjectId,
  name: string,
  duration: number,   // minutes
  calories: number,
  category: string ('Cardio' | 'Strength' | 'Flexibility' | 'HIIT' | 'Other', default: 'Other'),
  difficulty: string ('Beginner' | 'Intermediate' | 'Advanced', default: 'Beginner'),
  userId: ObjectId | null (ref: User),  // null for global exercises
  createdAt: Date,
  updatedAt: Date
}
```

### FinishedExercise Schema
```typescript
// Collection: finishedExercises
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  name: string,
  duration: number,   // minutes
  calories: number,
  date: Date,
  state: string ('completed' | 'cancelled'),
  createdAt: Date,
  updatedAt: Date
}
```

### WorkoutPlan Schema
```typescript
// Collection: workoutPlans
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  name: string,
  exerciseIds: ObjectId[] (ref: AvailableExercise),
  isTemplate: boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Goal Schema
```typescript
// Collection: goals
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  weekStart: Date,
  targetSessions: number | null,
  targetCalories: number | null,
  targetMinutes: number | null,
  type?: 'weight' | 'steps' | 'calories' | 'workout_frequency' | 'custom',
  title?: string,
  description?: string,
  targetValue?: number,
  currentValue?: number,
  unit?: string,
  startDate?: Date,
  targetDate?: Date,
  status?: 'active' | 'completed' | 'abandoned',
  createdAt: Date,
  updatedAt: Date
}
```

### Thread Schema
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  title: string,
  isActive: boolean,
  lastMessageAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Message Schema
```typescript
{
  _id: ObjectId,
  threadId: ObjectId (ref: Thread),
  userId: ObjectId (ref: User),
  content: string,
  sender: string ('user' | 'bot'),
  metadata?: object,
  createdAt: Date,
  updatedAt: Date
}
```

### Meal Schema
```typescript
{
  _id: ObjectId,
  title: string,
  slug: string (unique),
  image: string,
  summary: string,
  instructions: string,
  creator: string,
  creator_email: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Recipe Schema
```typescript
{
  _id: ObjectId,
  title: string,
  description?: string,
  ingredients: (string | { name: string; quantity: number; unit: string })[],
  instructions: string | string[],
  cookingTime?: number,        // total time in minutes
  servings?: number,
  difficulty: string ('easy' | 'medium' | 'hard'; default 'easy'),
  category?: string,
  imageUrl?: string,
  authorId?: string,
  createdAt: Date,
  updatedAt: Date
}
```

New recipe creation responses include `id` and `_id`; lean list/detail
responses also add `id`.

### Favorite Schema
```typescript
{
  _id: ObjectId,
  userId: string,
  recipeId: string,
  createdAt: Date,
  updatedAt: Date
}
// Unique compound index on (userId, recipeId)
```

### Rating Schema
```typescript
{
  _id: ObjectId,
  userId: string,
  recipeId: string,
  rating: number (1-5),
  createdAt: Date,
  updatedAt: Date
}
// Unique compound index on (userId, recipeId)
```

### Comment Schema
```typescript
{
  _id: ObjectId,
  recipeId: string,
  userId: string,
  text: string (max 1000 chars),
  createdAt: Date,
  updatedAt: Date
}
```

### ShoppingList Schema
```typescript
{
  _id: ObjectId,
  userId: string,
  name: string,
  quantity: number,
  unit: string,
  checked: boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### RecipeCategory Schema
```typescript
{
  _id: ObjectId,
  name: string (unique),
  icon: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Note and NoteFolder Schemas

Both use the default MongoDB connection and string `_id` values (generated
UUIDs when not supplied); user ownership is stored as `userId: string`.

```typescript
Note: {
  _id: string, userId: string, title: string, content: string, color: string,
  folderId?: string | null, favorite: boolean, deleted: boolean,
  deletedAt: Date | null, isChecklist: boolean,
  checklistItems: { id: string, text: string, checked: boolean, order: number }[],
  createdAt: Date, updatedAt: Date
}
NoteFolder: {
  _id: string, userId: string, name: string, icon: string, color: string,
  order: number, createdAt: Date, updatedAt: Date
}
```

---

## Environment & Config Notes

Create a `.env` file at the root of the project:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/test
MONGODB_ESTORE_URI=mongodb://localhost:27017/estore
MONGODB_RECIPES_URI=mongodb://localhost:27017/recipes
MONGODB_MEALS_URI=mongodb://localhost:27017/meals

# JWT Configuration
# IMPORTANT: Change this to a strong random string in production
JWT_SECRET=your-super-secure-secret-key-change-this-in-production
JWT_EXPIRATION=24h

# Server Configuration
PORT=3000
CORS_ORIGINS=http://localhost:3000,http://localhost:4200,http://localhost,http://localhost:8100,https://your-frontend.com

# MAX_FILE_SIZE and UPLOAD_PATH are currently not read by the upload utility.
# The implemented limit is fixed at 5 MB; paths are ./uploads/recipes and ./uploads/images.
```

**Key Notes:**
- `JWT_EXPIRATION` is validated as required; the auth module falls back to `24h` only if an empty value bypasses startup validation. Re-login after expiry.
- The default database is used for auth, employees, exercises, goals, workout plans, threads, messages, notes and folders; bot is stateless.
- The `estore` database is used for products, cart, orders, and addresses.
- The `recipes` database is used for recipes, favorites, ratings, comments, shopping lists, and recipe categories.
- The `meals` database is used for the meal catalog.
- Uploaded files are stored locally in `./uploads/` and served as static assets.
- CORS always allows `https://localhost` for Android Capacitor WebViews, even
  when `CORS_ORIGINS` is set. The remaining defaults are `http://localhost:3000`,
  `http://localhost:4200`, `http://localhost` and `http://localhost:8100`.
  Set `CORS_ORIGINS` to a comma-separated list to replace those remaining
  defaults with your web/Ionic and production frontend origins; whitespace
  around entries is ignored. An unset or empty value uses the defaults.
- Origins must match exactly, including scheme and port: `https://localhost`
  is distinct from `http://localhost` and `https://localhost:8100`. When
  deploying, restart the backend to load the new code or environment, and
  check that the login preflight returns `Access-Control-Allow-Origin` for
  the origin sent by the client.
- Keep `.env` local: do not commit real database credentials, JWT secrets or
  password-reset values; rotate exposed values.

---

## Improvements & Recommendations

### 🔒 Security Enhancements

1. **Rate Limiting:**
   - Add `@nestjs/throttler` to prevent brute force attacks on auth endpoints
   ```bash
   npm install @nestjs/throttler
   ```

2. **CORS Configuration:**
   - Set production frontend origins explicitly via `CORS_ORIGINS` and keep
     the Android Capacitor origin `https://localhost` in mind; it is always allowed.
   ```typescript
   app.enableCors({
     origin: ['https://localhost', 'http://localhost:4200', 'https://your-frontend.com'],
     credentials: true,
   });
   ```

3. **Helmet.js:**
   - Add security headers
   ```bash
   npm install helmet
   ```

4. **Input Sanitization:**
   - Add input sanitization for MongoDB queries to prevent NoSQL injection

5. **Auth Guards on Recipe CRUD:**
   - Currently all recipe create/update/delete endpoints are public; consider adding `JwtAuthGuard` to protect them

### 📝 Documentation Improvements

1. **Swagger Annotations:**
   - Add `addBearerAuth()` to the Swagger builder; add missing method-level
     security and operation/response/multipart documentation. See
     [SWAGGER_MODULES_STATUS.md](SWAGGER_MODULES_STATUS.md).
   ```typescript
   @ApiTags('products')
   @ApiResponse({ status: 200, description: 'Products retrieved successfully' })
   ```

2. **README Updates:**
   - Basic setup and commands are documented; operational seeding guidance
     and a reproducible live-database integration workflow are still pending.

### 🏗️ Architecture Improvements

1. **Error Handling:**
   - Implement global exception filter
   - Standardize error response format
   ```typescript
   {
     statusCode: 400,
     message: "Validation failed",
     errors: [...],
     timestamp: "2024-01-01T00:00:00.000Z",
     path: "/api/cart"
   }
   ```

2. **Logging:**
   - Implement structured logging (Winston or Pino)
   - Log all authentication attempts
   - Log all errors with context

3. **Refresh Tokens:**
   - Implement short-lived access tokens + long-lived refresh tokens for better security

4. **Pagination:**
   - Employees, orders and products already support pagination; other list
     endpoints may be paginated if needed.
   ```
   GET /api/products?page=1&limit=20
   ```

### 🧪 Testing

1. **Unit Tests:**
   - Controller/HTTP tests exist for home, notes/folders, goals and recipes.
     Broader service and integration coverage remains pending.

2. **E2E Tests:**
   - The e2e project currently tests only `GET /api`; authentication and
     checkout flows are not covered.

3. **Integration Tests:**
   - Test database operations

### 🚀 Performance Optimizations

1. **Caching:**
   - Implement Redis caching for frequently accessed data (e.g., product lists)

2. **Database Query Optimization:**
   - Use `lean()` for read-only queries
   - Use `select()` to fetch only needed fields

### 🔄 Additional Features

1. **Email Notifications:**
   - Order confirmation emails
   - Password reset emails (the forgot-password endpoint is implemented; wire up email delivery)
   - Implement with Nodemailer or SendGrid

2. **Payment Integration:**
   - Integrate Stripe/PayPal for actual payment processing
   - Add payment status tracking

3. **Inventory Management:**
   - Add stock tracking to products
   - Prevent ordering out-of-stock items

4. **Order Status Updates:**
   - Add ability to update order status
   - Implement order tracking

5. **Product Reviews:**
   - Recipe ratings are implemented; product reviews and ratings are not.

### 🐳 DevOps

1. **Docker:**
   - Create Dockerfile
   - Create docker-compose.yml for easy setup

2. **CI/CD:**
   - Set up GitHub Actions for automated testing and deployment

3. **Environment Management:**
   - Separate configs for dev/staging/production

### Other known gaps

- `/api/auth/refresh` and refresh tokens are not implemented.
- `/api/recipes/summary` is not implemented. `GET /api/recipes` is paginated
  (`data`, `page`, `totalPages`, `totalItems`), not a bare array.
- Thread/message creation routes are not exposed; message reads currently do
  not verify that the authenticated user owns the thread.
- The frontend's recipe model uses string ingredients and optional fields; the
  backend supports those, but legacy recipe data may still contain objects.
- Games scores are simulated; bot weather/currency responses are static.
- Recipe CRUD is public; uploads and employee CRUD are also public. Explicit
  ownership/authorization policies should be decided before exposing them
  beyond a trusted environment.

---

## Quick Start Checklist for Frontend Developers

- [ ] Install frontend dependencies (axios/http-client)
- [ ] Set up environment configuration with API base URL
- [ ] Create authentication service with token management
- [ ] Implement axios/HTTP interceptors for automatic token injection
- [ ] Create protected route guards
- [ ] Implement login/register pages
- [ ] Choose token storage deliberately; the API currently uses bearer tokens,
  not httpOnly cookies. Avoid assuming cookie support exists.
- [ ] Handle 401 responses globally (redirect to login)
- [ ] Implement logout functionality (calls `POST /api/auth/logout` to blacklist token)
- [ ] Create service files for each API module (products, cart, orders, etc.)
- [ ] Test authentication flow
- [ ] Implement error handling UI (toasts/notifications)
- [ ] Test all protected routes
- [ ] Implement loading states during API calls
- [ ] Add API call retry logic (optional)
- [ ] Set up SSE for real-time features (games scores) using `EventSource`
- [ ] Implement recipe image upload with multipart/form-data (form field: `file`)
- [ ] Add recipe search and filtering
- [ ] Implement favorites and ratings UI (use `/api/recipes/:id/favorite` and `/api/recipes/:id/rate`)
- [ ] Create shopping list management interface

---

## Recipe Management Features

### Key Features Implemented:

1. **Recipe CRUD Operations**
   - Create, read, update, delete recipes (all routes currently public)
   - Rich recipe data with ingredients, instructions, cooking time, servings, difficulty

2. **Advanced Search & Filtering**
   - Full-text search across titles and descriptions
   - Filter by category, difficulty, and authorId
   - Pagination support for large datasets
   - MongoDB text indexes for optimized search performance

3. **Social Features**
   - User favorites: add/remove via `POST/DELETE /api/recipes/:id/favorite`
   - 1–5 star rating system with automatic upsert via `POST /api/recipes/:id/rate`
   - Comment system with author-only deletion
   - Automatic rating aggregation on recipe queries

4. **Media Management**
   - Recipe image uploads (up to 5 MB, form field: `file`)
   - Meal image uploads (up to 5 MB, form field: `image`)
   - Allowed types: JPEG, JPG, PNG, GIF, WebP
   - Static file serving at `/uploads/recipes/` and `/uploads/images/`
   - UUID-based unique filenames

5. **Shopping List**
   - Personal shopping lists per user (fields: `name`, `quantity` (number), `unit`, `checked`)
   - Check/uncheck items
   - Bulk delete checked items via `DELETE /api/shopping-list`
   - Shopping statistics: `{ total, checked, unchecked }`

6. **Category Management**
   - Organize recipes by cuisine/type (fields: `name`, `icon`)
   - Alphabetical sorting
   - Unique category names with conflict detection

### Database Optimizations:

- **Recipe Schema**: 5 indexes (text search, category, difficulty, authorId, createdAt)
- **Favorites/Ratings**: Compound unique indexes to prevent duplicates
- **Shopping List**: User-based isolation with efficient sorting indexes
- Recipes, favorites, ratings, comments, shopping list use the `recipes` MongoDB database

---

## Support & Contact

For questions or issues with the API:
- Check Swagger documentation: `http://localhost:3000/docs`
- Review this documentation
- Check error messages in API responses
- Verify authentication token is being sent correctly
- Ensure Content-Type headers are correct

---

**Last Updated:** December 2026
**Swagger Version:** 1.0
**API Base URL:** `http://localhost:3000/api`
**Swagger UI:** `http://localhost:3000/docs`

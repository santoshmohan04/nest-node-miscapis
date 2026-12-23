# Swagger API Testing Guide

Start the backend with `npm run start:dev` and open `http://localhost:3000/docs`.
The API base is `http://localhost:3000/api`. For runtime schemas and status
codes, use [API_DOCUMENTATION.md](API_DOCUMENTATION.md). The current Swagger
builder does not register the bearer security scheme, so use curl or another
REST client for protected calls until `addBearerAuth()` is configured. Public
endpoints can still be tried directly in Swagger.

## 1. Register and log in

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123","firstName":"John","lastName":"Doe"}'

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

Registration returns `201` (login returns `200`), with `access_token` and
`user`. Use the token as `Authorization: Bearer <access_token>`. The current
`GET /api/auth/me` returns `{ "user": { "userId": "...", "email": "...",
"firstName": "...", "lastName": "..." } }`, not a flat user object.

## 2. Browse products and use the cart

```bash
curl "http://localhost:3000/api/products?page=1&limit=20"
curl "http://localhost:3000/api/products/search?q=sony"
curl "http://localhost:3000/api/products/categorized"
```

The paginated product list returns `{ data, page, totalPages, totalItems }`;
categorized returns `{ cameras, smartphones, watches, shirts, products }`.
Use an actual product ID from your database:

```bash
curl -X POST http://localhost:3000/api/cart \
  -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" \
  -d '{"productId":"YOUR_PRODUCT_ID","quantity":2}'
curl http://localhost:3000/api/cart -H "Authorization: Bearer YOUR_TOKEN"
curl http://localhost:3000/api/cart/summary -H "Authorization: Bearer YOUR_TOKEN"
```

Adding returns `{ message, cartItemId }`; the message differs when adding a new
item versus incrementing an existing item. Summary uses 18% tax and flat 50
delivery when subtotal is positive, otherwise zero.

## 3. Preview and place an order

```bash
curl -X POST http://localhost:3000/api/orders/preview \
  -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"YOUR_PRODUCT_ID","quantity":2,"price":"100.00","name":"Example","image":"img/example.jpg"}]}'
```

For that example the totals are subtotal `200`, tax `36`, delivery `50`,
grand total `286`. To place an order, send the same `items` plus `"total":286`
to `POST /api/orders`. It returns `201` with
`{ "message": "Order placed successfully", "orderId": "..." }`, and clears the
cart. `GET /api/orders` returns `{ data, page, totalPages, totalItems }`.

## 4. Create a minimal recipe and log an exercise

```bash
curl -X POST http://localhost:3000/api/recipes \
  -H "Content-Type: application/json" \
  -d '{"title":"Idli","description":"Breakfast","ingredients":["Rice","sambar","chetney"]}'

curl -X POST http://localhost:3000/api/exercises/finished \
  -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Morning Run","duration":30,"calories":350,"date":"2026-04-27T06:00:00Z","state":"completed"}'
```

Recipes are public; `authorId` is optional and defaults to the bearer user if
supplied. `GET /api/recipes` returns the paginated `{ data, page, totalPages,
totalItems }` shape. All exercise routes require authentication; `duration`
is in minutes.

## 5. Test recent dashboard and notes routes

```bash
curl http://localhost:3000/api/home
curl http://localhost:3000/api/goals/current -H "Authorization: Bearer YOUR_TOKEN"
curl http://localhost:3000/api/notes -H "Authorization: Bearer YOUR_TOKEN"
curl http://localhost:3000/api/folders -H "Authorization: Bearer YOUR_TOKEN"
```

Home is public. Goals, notes and folders require authentication; an empty
goals/notes/folders result is `[]` with `200`.

## Troubleshooting

- `401`: token missing/invalid/expired, or revoked by logout; login again.
- `400`: check DTO constraints and types. Most IDs are MongoDB ObjectIds;
  notes/folders use string IDs and the employee API uses its custom `id`.
- `404`: verify ID and ownership for protected resources.
- Uploads are public, max 5 MB, types JPEG/JPG/PNG/GIF/WebP; recipe field
  `file`, meal field `image`. The response is `{ "url": "/uploads/..." }`.
- CORS always allows the Android Capacitor origin `https://localhost`. If
  `CORS_ORIGINS` is unset or empty, it also allows `http://localhost:3000`,
  `http://localhost:4200`, `http://localhost` and `http://localhost:8100`.
  Set `CORS_ORIGINS` to replace those remaining defaults with frontend origins.

See [SWAGGER_DOCUMENTATION_GUIDE.md](SWAGGER_DOCUMENTATION_GUIDE.md) and
[SWAGGER_MODULES_STATUS.md](SWAGGER_MODULES_STATUS.md) for remaining Swagger work.

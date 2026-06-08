# Swagger API Documentation Enhancement Guide

## Overview

The Swagger documentation for the Score API has been significantly enhanced to provide complete request/response type information, allowing users to test all APIs directly from the Swagger UI.

## What Has Been Improved

### 1. **API Property Decorators (@ApiProperty)**
All DTOs now include `@ApiProperty` decorators with:
- **Descriptions**: Clear explanations of what each field does
- **Examples**: Realistic sample values for each field
- **Type Information**: Proper TypeScript types with enum values
- **Validation Rules**: Min/max values, array types, required/optional status

### 2. **Controller Decorators**
All controllers now include:
- **@ApiTags**: Logical grouping of endpoints (e.g., "Authentication", "Products", "Cart")
- **@ApiOperation**: Clear summaries of what each endpoint does
- **@ApiResponse**: Detailed response schemas with status codes and examples
- **@ApiBody**: Request body schema documentation
- **@ApiParam**: Path parameter documentation with descriptions
- **@ApiQuery**: Query parameter documentation with descriptions
- **@ApiBearerAuth**: Indicates which endpoints require JWT authentication

### 3. **Response Type Documentation**
Each endpoint now explicitly defines:
- Success responses with example JSON payloads
- Error responses (401 Unauthorized, 404 Not Found, 400 Bad Request, etc.)
- Response status codes
- Response data types with nested object documentation

## Enhanced Modules

### Authentication Module (`/api/auth`)
**Endpoints:**
- `POST /auth/register` - Register new user with email, password, name
- `POST /auth/login` - Login with credentials → Get JWT token
- `GET /auth/me` - Get current user info (requires token)
- `POST /auth/logout` - Logout & blacklist token
- `POST /auth/change-password` - Change password for authenticated user
- `POST /auth/forgot-password` - Request password reset email
- `POST /auth/reset-password` - Reset password with token

**Example Request (Register):**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Example Response:**
```json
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

### Profile Module (`/api/profile`)
**Endpoints:**
- `GET /profile` - Get user profile
- `PUT /profile` - Update profile (firstName, lastName)
- `PUT /profile/password` - Change profile password

**Requires:** JWT Bearer Token

### Users Module (`/api/users`)
**Endpoints:**
- `PATCH /users/fcm-token` - Update FCM token for push notifications

### Products Module (`/api/products`)
**Endpoints:**
- `GET /products` - Get all products with pagination
- `GET /products/categorized` - Get products grouped by category
- `GET /products/search?q=query` - Search products
- `GET /products/category/:category` - Get products by category
- `GET /products/:id` - Get single product details
- `POST /products` - Create new product

**Example Query Parameters:**
```
GET /api/products?page=1&limit=20
```

**Example Response:**
```json
{
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg",
      "price": "36000.00",
      "title": "Sony DSLR",
      "category": "cameras"
    }
  ],
  "page": 1,
  "totalPages": 5,
  "totalItems": 100
}
```

### Cart Module (`/api/cart`) ⚠️ Requires JWT Token
**Endpoints:**
- `GET /cart` - Get all cart items
- `GET /cart/summary` - Get cart summary with totals
- `POST /cart` - Add product to cart
- `PATCH /cart/:id` - Update item quantity
- `DELETE /cart/:id` - Remove item from cart
- `DELETE /cart` - Clear entire cart

**Example Request (Add to Cart):**
```json
{
  "productId": "507f1f77bcf86cd799439011",
  "quantity": 2
}
```

**Example Response (Cart Summary):**
```json
{
  "itemsCount": 2,
  "subTotal": 72000,
  "tax": 5000,
  "delivery": 200,
  "grandTotal": 77200
}
```

### Orders Module (`/api/orders`) ⚠️ Requires JWT Token
**Endpoints:**
- `POST /orders` - Create new order
- `POST /orders/preview` - Preview order with totals
- `GET /orders` - Get user orders with pagination
- `GET /orders/:id` - Get order details

**Example Request (Create Order):**
```json
{
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "quantity": 2,
      "price": "35999.00",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg"
    }
  ],
  "total": 71998.00
}
```

### Addresses Module (`/api/addresses`) ⚠️ Requires JWT Token
**Endpoints:**
- `POST /addresses` - Create new address
- `GET /addresses` - Get all user addresses
- `GET /addresses/:id` - Get single address
- `PUT /addresses/:id` - Update address
- `DELETE /addresses/:id` - Delete address

**Example Request (Create Address):**
```json
{
  "fullName": "John Doe",
  "phone": "+1234567890",
  "addressLine1": "123 Main Street",
  "addressLine2": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "pincode": "10001",
  "country": "United States",
  "isDefault": true
}
```

### Recipes Module (`/api/recipes`)
**Endpoints:**
- `POST /recipes` - Create new recipe
- `GET /recipes` - Get recipes with pagination and filters
- `GET /recipes/:id` - Get recipe details
- `PUT /recipes/:id` - Update recipe
- `DELETE /recipes/:id` - Delete recipe

**Query Parameters:**
```
GET /api/recipes?page=1&limit=10&search=chocolate&category=desserts&difficulty=medium&authorId=507f...
```

**Example Request (Create Recipe):**
```json
{
  "title": "Chocolate Chip Cookies",
  "description": "Delicious homemade chocolate chip cookies",
  "imageUrl": "https://example.com/recipe.jpg",
  "cookingTime": 30,
  "servings": 4,
  "difficulty": "medium",
  "ingredients": [
    {
      "name": "flour",
      "quantity": 2,
      "unit": "cups"
    }
  ],
  "instructions": ["Preheat oven to 350°F", "Mix ingredients", "Bake for 12 minutes"],
  "authorId": "507f1f77bcf86cd799439011",
  "category": "desserts"
}
```

### Exercises Module (`/api/exercises`) ⚠️ Requires JWT Token
**Endpoints:**
- `GET /exercises/available` - Get available exercises
- `POST /exercises/available` - Create available exercise
- `DELETE /exercises/available/:id` - Delete available exercise
- `POST /exercises/finished` - Log finished exercise
- `GET /exercises/finished/stats` - Get exercise statistics
- `GET /exercises/finished/summary` - Get summary grouped by week/month
- `GET /exercises/finished` - Get all finished exercises
- `PUT /exercises/finished/:id` - Update finished exercise
- `DELETE /exercises/finished/:id` - Delete finished exercise

**Example Request (Log Finished Exercise):**
```json
{
  "name": "Running",
  "duration": 30,
  "calories": 300,
  "date": "2024-01-15T10:30:00Z",
  "state": "completed"
}
```

**Example Response (Exercise Stats):**
```json
{
  "totalSessions": 24,
  "totalCalories": 7200,
  "totalDuration": 720,
  "streakDays": 5,
  "completionRate": 85.5
}
```

## How to Test APIs in Swagger

### 1. **Access Swagger UI**
Navigate to: `http://localhost:3000/docs`

### 2. **Test Unauthenticated Endpoints**
- Click on any endpoint (e.g., `GET /products`)
- Click "Try it out"
- Add query parameters if needed
- Click "Execute"
- View the response immediately

### 3. **Test Authenticated Endpoints**
1. **First, get a token:**
   - Go to `POST /auth/login`
   - Click "Try it out"
   - Enter test credentials:
     ```json
     {
       "email": "user@example.com",
       "password": "password123"
     }
     ```
   - Click "Execute"
   - Copy the `access_token` from the response

2. **Use token for protected endpoints:**
   - Click the "Authorize" button (green lock icon) at the top
   - Paste: `Bearer <your_access_token>`
   - Click "Authorize"
   - Now all subsequent requests will include the token

### 4. **View Request/Response Details**
- **Request body**: Pre-filled with example data, fully editable
- **Response**: Shows actual JSON returned from server
- **Response headers**: HTTP status, content-type, etc.
- **Curl command**: Copy ready-to-use curl command

## Key Features Added

✅ **Complete Request Documentation**
- All required fields marked clearly
- Example values for every field
- Validation rules (min/max, enum values)
- Optional vs required fields

✅ **Complete Response Documentation**
- Success response with example JSON
- Multiple error responses (401, 404, 400, etc.)
- Proper HTTP status codes
- Nested object documentation

✅ **Authorization**
- Bearer token authentication marked with @ApiBearerAuth
- Clear indication of which endpoints need authentication
- One-click authorization in Swagger UI

✅ **Query Parameters**
- All filters and search parameters documented
- Default values shown
- Examples provided

✅ **Path Parameters**
- ID parameters clearly documented
- Format and type information

✅ **Organized by Module**
- Endpoints grouped by functionality using tags
- Easy navigation between different API sections
- Logical resource hierarchy

## Testing Workflow Example

### Testing Product Search with Cart Purchase

1. **Search Products:**
   - `GET /api/products/search?q=sony`
   - View matching products

2. **View Product Details:**
   - `GET /api/products/{id}`
   - See full product information

3. **Add to Cart:**
   - Login first to get token
   - `POST /api/cart` with productId and quantity
   - View cart item created

4. **View Cart:**
   - `GET /api/cart`
   - See all items with details

5. **Get Cart Summary:**
   - `GET /api/cart/summary`
   - See totals and charges

6. **Preview Order:**
   - `POST /api/orders/preview`
   - See final totals

7. **Create Order:**
   - `POST /api/orders`
   - Order created successfully

## Common Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request succeeded |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Token required or invalid |
| 404 | Not Found - Resource doesn't exist |
| 500 | Server Error - Internal server error |

## Tips & Tricks

🎯 **Copy Curl Commands**: Swagger shows curl commands for every request - copy and use in terminal

🔑 **Token Expiration**: If you get 401 errors, get a new token via `/auth/login`

📋 **Default Values**: Pagination defaults to page=1, limit=20

🔍 **Search**: Most list endpoints support search/filter parameters

💾 **Data Persistence**: All data is saved to MongoDB - changes persist between requests

## Troubleshooting

**Issue**: Getting 401 Unauthorized
- **Solution**: Click "Authorize" button and add your Bearer token

**Issue**: Cannot see request/response examples
- **Solution**: Scroll down in the endpoint details panel

**Issue**: Validation errors when testing
- **Solution**: Check the @ApiProperty examples for correct format

## Next Steps

- Test all endpoints from Swagger UI
- Use curl commands for automation
- Integrate with frontend applications
- Build client SDKs using Swagger specification

---

**Last Updated**: 2024
**API Version**: 1.0
**Swagger UI Location**: `http://localhost:3000/docs`

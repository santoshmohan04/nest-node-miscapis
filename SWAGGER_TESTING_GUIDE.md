# Swagger API Testing Guide - Step by Step

## Quick Start

### 1. Start Your Application
```bash
npm start
# or
nx serve score-api
```

### 2. Open Swagger UI
Navigate to: **http://localhost:3000/docs**

You should see all API endpoints organized by tags with full documentation.

---

## Complete Testing Scenario: User Registration & Shopping

Follow these steps to test the complete flow:

### Step 1: Register a New User

**Endpoint:** `POST /api/auth/register`

1. Scroll to the **Authentication** section
2. Find `POST /auth/register`
3. Click **"Try it out"**
4. The request body will appear with a pre-filled example:

```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

5. Modify the email and password if you like
6. Click **"Execute"** button
7. Scroll down to see the response:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NDc5YWIxMjM0NTY3ODkwYWJjZGVmMDEiLCJpYXQiOjE2ODU3NzYwNTksImV4cCI6MTY4NTg2MjQ1OX0.XlwDZi5...",
  "user": {
    "id": "6479ab1234567890abcdef01",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**⚠️ Important**: Copy the `access_token` value - you'll need it for protected endpoints!

---

### Step 2: Authorize with Bearer Token

1. Scroll to the top of the Swagger page
2. Click the green **"Authorize"** button (🔓 Authorize)
3. A dialog will appear with text field
4. Paste your token in this format:

```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NDc5YWIxMjM0NTY3ODkwYWJjZGVmMDEiLCJpYXQiOjE2ODU3NzYwNTksImV4cCI6MTY4NTg2MjQ1OX0.XlwDZi5...
```

5. Click **"Authorize"**
6. A padlock icon (🔒) will appear - this means you're authenticated!

---

### Step 3: View Your Profile

Now that you're authenticated, test protected endpoints:

**Endpoint:** `GET /api/auth/me`

1. Scroll to **Authentication** section
2. Find `GET /auth/me`
3. Click **"Try it out"**
4. No parameters needed!
5. Click **"Execute"**
6. Response will show your user profile:

```json
{
  "id": "6479ab1234567890abcdef01",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe"
}
```

---

### Step 4: Create a Shipping Address

**Endpoint:** `POST /api/addresses`

1. Scroll to **Addresses** section
2. Find `POST /addresses`
3. Click **"Try it out"**
4. Edit the request body with your address:

```json
{
  "fullName": "John Doe",
  "phone": "+1-555-0123",
  "addressLine1": "123 Oak Street",
  "addressLine2": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "pincode": "10001",
  "country": "United States",
  "isDefault": true
}
```

5. Click **"Execute"**
6. Response shows your created address:

```json
{
  "id": "507f1f77bcf86cd799439011",
  "fullName": "John Doe",
  "phone": "+1-555-0123",
  "addressLine1": "123 Oak Street",
  "addressLine2": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "pincode": "10001",
  "country": "United States",
  "isDefault": true,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

---

### Step 5: Browse Products

**Endpoint:** `GET /api/products/categorized`

1. Scroll to **Products** section
2. Find `GET /products/categorized`
3. Click **"Try it out"**
4. Click **"Execute"**
5. View all products organized by category:

```json
{
  "cameras": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg",
      "price": "36000.00",
      "title": "Sony DSLR",
      "category": "cameras"
    }
  ],
  "smartphones": [...],
  "watches": [...],
  "shirts": [...],
  "products": [...]
}
```

---

### Step 6: Search for Products

**Endpoint:** `GET /api/products/search`

1. Find `GET /products/search` in **Products** section
2. Click **"Try it out"**
3. In the `q` parameter field, type: `sony`
4. Click **"Execute"**
5. View matching products

---

### Step 7: Add Products to Cart

**Endpoint:** `POST /api/cart`

1. Scroll to **Cart** section
2. Find `POST /cart`
3. Click **"Try it out"**
4. Enter request body:

```json
{
  "productId": "507f1f77bcf86cd799439011",
  "quantity": 2
}
```

(Use an actual product ID from your search results)

5. Click **"Execute"**
6. Response shows:

```json
{
  "message": "Product added to cart",
  "cartItemId": "507f1f77bcf86cd799439012"
}
```

---

### Step 8: View Your Cart

**Endpoint:** `GET /api/cart`

1. Find `GET /cart` in **Cart** section
2. Click **"Try it out"**
3. Click **"Execute"**
4. See all items in your cart with product details:

```json
[
  {
    "id": "507f1f77bcf86cd799439012",
    "productId": "507f1f77bcf86cd799439011",
    "quantity": 2,
    "userId": "6479ab1234567890abcdef01",
    "product": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg",
      "price": "36000.00",
      "title": "Sony DSLR",
      "category": "cameras"
    }
  }
]
```

---

### Step 9: Preview Order with Totals

**Endpoint:** `POST /api/orders/preview`

1. Scroll to **Orders** section
2. Find `POST /orders/preview`
3. Click **"Try it out"**
4. Enter the items you want to preview:

```json
{
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "quantity": 2,
      "price": "36000.00",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg"
    }
  ]
}
```

5. Click **"Execute"**
6. See the order summary with all charges:

```json
{
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "quantity": 2,
      "price": "36000.00",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg"
    }
  ],
  "subTotal": 72000.00,
  "tax": 5000.00,
  "delivery": 200.00,
  "grandTotal": 77200.00
}
```

---

### Step 10: Place Order

**Endpoint:** `POST /api/orders`

1. Find `POST /orders` in **Orders** section
2. Click **"Try it out"**
3. Enter request with items and total:

```json
{
  "items": [
    {
      "productId": "507f1f77bcf86cd799439011",
      "quantity": 2,
      "price": "36000.00",
      "name": "Sony DSLR Camera",
      "image": "img/3.jpg"
    }
  ],
  "total": 77200.00
}
```

4. Click **"Execute"**
5. Order is created:

```json
{
  "message": "Order created",
  "orderId": "507f1f77bcf86cd799439013"
}
```

---

### Step 11: View Your Orders

**Endpoint:** `GET /api/orders`

1. Find `GET /orders` in **Orders** section
2. Click **"Try it out"**
3. Optional: Set page and limit parameters
4. Click **"Execute"**
5. View all your orders with pagination:

```json
{
  "data": [
    {
      "id": "507f1f77bcf86cd799439013",
      "items": [...],
      "total": 77200.00,
      "date": "2024-01-15T10:30:00Z",
      "status": "pending"
    }
  ],
  "page": 1,
  "totalPages": 1,
  "totalItems": 1
}
```

---

## Advanced Testing: Recipes & Exercises

### Create a Recipe

**Endpoint:** `POST /api/recipes`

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
    },
    {
      "name": "chocolate chips",
      "quantity": 1.5,
      "unit": "cups"
    }
  ],
  "instructions": [
    "Preheat oven to 350°F",
    "Mix butter and sugar",
    "Add eggs and vanilla",
    "Mix in flour",
    "Fold in chocolate chips",
    "Bake for 12 minutes"
  ],
  "authorId": "YOUR_USER_ID",
  "category": "desserts"
}
```

### Log an Exercise

**Endpoint:** `POST /api/exercises/finished`

```json
{
  "name": "Morning Run",
  "duration": 30,
  "calories": 350,
  "date": "2024-01-15T06:00:00Z",
  "state": "completed"
}
```

### Get Exercise Stats

**Endpoint:** `GET /api/exercises/finished/stats`

Response shows your exercise statistics:

```json
{
  "totalSessions": 24,
  "totalCalories": 7200,
  "totalDuration": 720,
  "streakDays": 5,
  "completionRate": 85.5
}
```

---

## Copy as Curl

One of Swagger's best features is generating curl commands:

1. After clicking **"Try it out"** and **"Execute"**
2. Look for the **"Curl"** section
3. Click to expand it
4. Copy the entire curl command
5. Paste into terminal to repeat the request

**Example Curl Command:**
```bash
curl -X GET "http://localhost:3000/api/products?page=1&limit=20" \
  -H "accept: application/json"
```

For authenticated endpoints, the token is automatically included:
```bash
curl -X GET "http://localhost:3000/api/cart" \
  -H "accept: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Troubleshooting

### Issue: "Unauthorized" (401) Error

**Solution:** 
1. Make sure you clicked **"Authorize"** button
2. Verify token format: `Bearer YOUR_TOKEN`
3. Token may have expired - get a new one from `/auth/login`

### Issue: "Not Found" (404) Error

**Solution:**
- Resource doesn't exist
- Check ID format (should be valid MongoDB ObjectId)
- Verify you used correct product/address/order IDs

### Issue: Validation Error (400)

**Solution:**
- Check all required fields are provided
- Verify data types match (string, number, etc.)
- Review the @ApiProperty examples for correct format

### Issue: CORS Error

**Solution:**
- Ensure your frontend is on allowed origins
- Check `CORS_ORIGINS` environment variable
- Swagger UI should work fine (localhost:3000/docs)

---

## Key Features to Try

✅ **Search & Filter**
- Search products by name
- Filter recipes by difficulty
- Paginate through results

✅ **Complete Data Flow**
- Register → Login → Browse → Cart → Order

✅ **File Uploads** (if implemented)
- Upload recipe images
- File size limits shown in documentation

✅ **Real-time Statistics**
- Exercise stats updated immediately
- Cart totals calculated dynamically

✅ **Validation**
- Try invalid data
- See validation error messages
- Understand what's required

---

## Pro Tips

🎯 **Test in Order**
- Create account first
- Then add addresses
- Then browse and cart
- Finally place orders

🔑 **Keep Token Handy**
- Copy your token when you register
- Use it for all protected endpoints
- Tokens may expire (check error messages)

📋 **Use Examples**
- Swagger provides examples for every field
- Modify examples rather than typing from scratch
- Examples show correct data types

💾 **Data Persistence**
- All changes are saved to MongoDB
- You can test multiple times
- Check database to verify data

🔄 **Try Multiple Scenarios**
- Test with different data
- Try error cases (invalid IDs, etc.)
- Verify response formats

---

## Next Steps

1. ✅ Test all endpoints
2. ✅ Understand request/response formats
3. ✅ Use Curl commands in scripts
4. ✅ Integrate with frontend
5. ✅ Build automated tests

---

**Happy Testing! 🚀**

For more details, see: **SWAGGER_DOCUMENTATION_GUIDE.md**

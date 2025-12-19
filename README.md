# Test Task Backend

A complete TypeScript Express.js backend implementation featuring LRU cache, async job queue, rate limiting, and comprehensive API endpoints.

## Features

- **LRU In-Memory Cache** with TTL (60 seconds) and automatic cleanup
- **Async Job Queue** for sequential processing
- **Custom Rate Limiting** (10 requests/60s and 5 requests/10s per IP)
- **Performance Metrics** tracking (average response time)
- **Concurrent Request Deduplication** to prevent duplicate DB calls
- **RESTful API** for user management
- **Comprehensive Test Suite** with Jest and Supertest

## Prerequisites

### Node Version

This project requires **Node.js version 18.x or higher**.

To check your Node version:

```bash
node --version
```

If you need to install or switch Node versions, consider using [nvm](https://github.com/nvm-sh/nvm) (Node Version Manager).

## Installation

Install all dependencies:

```bash
npm install
```

This will install:

- **Express.js** - Web framework
- **TypeScript** - Type-safe JavaScript
- **CORS** - Cross-origin resource sharing
- **Morgan** - HTTP request logger
- **lru-cache** - LRU cache implementation
- **Jest** - Testing framework
- **Supertest** - HTTP assertion library
- **ts-jest** - TypeScript support for Jest
- **tsx** - TypeScript execution

## Running the Application

### Development Mode

Start the development server with hot-reload:

```bash
npm run dev
```

The server will start at `http://localhost:3000`

### Production Mode

Build the TypeScript code:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## Testing

Run the test suite:

```bash
npm test
```

This will execute all tests using Jest with the following test suites:

- **Cache Behavior Tests** - Verifies caching, TTL, and cache stats
- **Concurrency Tests** - Tests in-flight request deduplication
- **Rate Limiter Tests** - Validates rate limiting functionality
- **Queue Tests** - Ensures sequential job processing
- **User CRUD Tests** - Tests user creation and retrieval
- **Cache Endpoint Tests** - Tests cache management endpoints

## Packages Used

### Cache Implementation

We use **[lru-cache](https://www.npmjs.com/package/lru-cache)** package for the LRU cache implementation. This package provides:

- Efficient LRU (Least Recently Used) eviction
- TTL (Time To Live) support
- Automatic expiration handling
- High performance with O(1) operations

The cache is wrapped in a custom `LRUCache` class that adds:

- Hit/miss tracking for statistics
- Custom stats API (`getStats()`)
- Background cleanup interval
- Integration with our application's needs

### Rate Limiting

**Note**: I could have used **[rate-limiter-flexible](https://www.npmjs.com/package/rate-limiter-flexible)** package for rate limiting, but I implemented a **custom rate limiter** to showcase development skills and understanding of rate limiting algorithms.

Our custom implementation includes:

- Dual-window rate limiting (10 requests/60s and 5 requests/10s)
- IP-based tracking
- Automatic cleanup of old timestamps
- Meaningful error messages
- Test-friendly reset functionality

### Other Key Packages

- **express** - Web application framework
- **typescript** - Type-safe JavaScript
- **cors** - Enable CORS
- **morgan** - HTTP request logger
- **jest** - Testing framework
- **supertest** - HTTP assertions for testing
- **tsx** - Fast TypeScript execution

## Postman Collection

A complete Postman collection is included in the project root: `postman_collection.json`

### Importing the Collection

1. Open Postman
2. Click **Import** button (top left)
3. Select **File** tab
4. Choose `postman_collection.json` from the project root
5. Click **Import**

### Collection Structure

The collection includes:

#### **Users Endpoints**

- `GET /users/:id` - Get user by ID (with examples for users 1, 2, 3)
- `GET /users/999` - Test 404 response (user not found)
- `GET /users/invalid` - Test 400 response (invalid ID)
- `POST /users` - Create new user (with example body)
- `POST /users` (Duplicate) - Test 409 conflict response
- `POST /users` (Missing Fields) - Test 400 validation error

#### **Cache Endpoints**

- `GET /cache-status` - Get cache statistics (size, hits, misses, avg response time)
- `DELETE /cache` - Clear cache and reset metrics

#### **Health Check**

- `GET /health` - Health check endpoint

#### **Rate Limiting Tests**

- Test endpoints for rate limiting scenarios

### Configuration

The collection uses a variable `{{baseUrl}}` set to `http://localhost:3000` by default.

To change the base URL:

1. Select the collection in Postman
2. Go to **Variables** tab
3. Update the `baseUrl` value

### Example Requests

**Create a User:**

```json
POST /users
Content-Type: application/json

{
  "id": 4,
  "name": "Bob Wilson",
  "email": "bob@example.com"
}
```

**Get Cache Status:**

```
GET /cache-status
```

**Clear Cache:**

```
DELETE /cache
```

## 🏗️ Project Structure

```
src/
  ├── index.ts              # Application entry point
  ├── app.ts                # Express app configuration
  ├── mockData.ts           # Mock user data
  ├── types/
  │   └── user.ts           # TypeScript type definitions
  ├── cache/
  │   ├── LRUCache.ts       # LRU cache wrapper with stats
  │   └── cacheInstance.ts  # Shared cache instance
  ├── queue/
  │   └── jobQueue.ts       # Async job queue implementation
  ├── middleware/
  │   ├── rateLimiter.ts    # Custom rate limiting middleware
  │   └── metrics.ts        # Performance metrics middleware
  └── routes/
      ├── users.ts          # User management routes
      └── cache.ts          # Cache management routes

tests/
  ├── cache.test.ts         # Cache behavior tests
  ├── concurrency.test.ts   # Concurrency deduplication tests
  ├── rateLimiter.test.ts   # Rate limiting tests
  ├── queue.test.ts         # Job queue tests
  ├── users.test.ts         # User CRUD tests
  ├── cacheEndpoints.test.ts # Cache endpoint tests
  ├── helpers.ts            # Test helper functions
  └── setup.ts              # Test setup and teardown
```

## 🔧 API Endpoints

### Users

- `GET /users/:id` - Get user by ID

  - Returns 200 with user data if found
  - Returns 404 if user not found
  - Returns 400 if ID is invalid
  - Uses caching for performance

- `POST /users` - Create a new user
  - Request body: `{ id: number, name: string, email: string }`
  - Returns 201 with created user
  - Returns 409 if user ID already exists
  - Returns 400 if validation fails
  - User is immediately cached

### Cache Management

- `GET /cache-status` - Get cache statistics

  - Returns: `{ size, hits, misses, avgResponseTimeMs }`

- `DELETE /cache` - Clear cache and reset metrics
  - Returns success message

### Health

- `GET /health` - Health check
  - Returns: `{ status: "ok" }`

## 🎯 Key Features Explained

### LRU Cache

- Capacity: 100 items
- TTL: 60 seconds
- Automatic background cleanup every 5 seconds
- Tracks hits, misses, and size

### Rate Limiting

- **10 requests per 60 seconds** per IP
- **5 requests per 10 seconds** per IP
- Returns 429 (Too Many Requests) when exceeded
- Custom implementation showcasing algorithm understanding

### Concurrent Request Deduplication

- Multiple simultaneous requests for the same user ID share a single database call
- Prevents duplicate database queries
- Uses in-flight fetch map to track ongoing requests

### Async Job Queue

- Processes jobs sequentially (one at a time)
- Ensures proper ordering of database operations
- Handles errors gracefully

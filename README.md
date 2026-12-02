# EventHive API

EventHive is a backend for an event and ticket booking platform. Organizers create and manage events. Attendees and organizers browse events, book tickets with seat-count checks, view their bookings and cancel them.

## Links

| | |
|---|---|
| Live API | https://eventhive-server-hazel.vercel.app |
| GitHub repository | https://github.com/kouser-ahamed/eventhive-server |
| Interview video | https://drive.google.com/file/d/1Dgo-eLMgQN80rdJ3r0Q38wVUvEFoApJW/view?usp=sharing |

## Tech stack

- Node.js 24, TypeScript (`strict: true`)
- Express 5, feature-based modules (`route` → `controller` → `service`)
- PostgreSQL (NeonDB) with the native `pg` `Pool`, raw parameterized SQL, no ORM
- bcrypt (10 salt rounds), jsonwebtoken
- Zod validation through a custom middleware
- Centralized error handling with a custom `AppError` class
- Deployed on Vercel (built with tsup)

## Features

### Accounts and access

- Sign up as an `attendee` (the default) or an `organizer`.
- Passwords are hashed with bcrypt and never appear in a response.
- Login returns a JWT whose payload is only `{ id, role }`.
- Protected routes accept the token as `Authorization: Bearer <token>` or `Authorization: <token>`.
- Role checks guard every protected route: a missing or invalid token gets `401`, and the wrong role gets `403`.

### Events

- Anyone can list events or open one event, without logging in.
- The list is newest first and supports a case-insensitive partial search on title and description.
- A single event includes its organizer's `id`, `name` and `email`.
- Organizers create events and can update or delete only their own.
- An update changes only the fields that are sent.
- When `total_seats` changes, `available_seats` is recalculated from the tickets already sold, and the total cannot go below that number.
- An event with confirmed bookings cannot be deleted. Its cancelled bookings are removed with it.

### Bookings

- Attendees and organizers can book tickets for upcoming events. Organizers cannot book their own events.
- A booking is rejected when it asks for more tickets than the event has left.
- The server calculates `total_price = tickets_booked × price`. A later price change does not affect existing bookings.
- Users see only their own bookings, newest first, with the event's title, date and location.
- Users can cancel only their own bookings, before the event starts. Cancelling returns the seats to the event.

### Data safety

- Booking, cancelling, updating and deleting run inside database transactions with row locks, so two people cannot buy the same last seat.
- Every query is parameterized, which prevents SQL injection.
- The database enforces its own rules with `CHECK`, `UNIQUE`, `NOT NULL` and foreign-key constraints, and a trigger refreshes `updated_at` on every update.
- All input is validated with Zod. Errors use one JSON format and never expose stack traces or SQL.

## Project structure

```text
eventhive-server/
├── dist/                           # build output (npm run build), used by Vercel
│   ├── server.js
│   ├── server.js.map
│   ├── server.cjs
│   └── server.cjs.map
├── src/
│   ├── server.ts                   # starts the server, exports the app
│   ├── app.ts                      # Express app: JSON parser, routes, 404 and error handlers
│   ├── config/
│   │   ├── env.ts                  # reads and checks environment variables
│   │   └── db.ts                   # PostgreSQL connection pool (pg Pool)
│   ├── db/
│   │   ├── schema.sql              # tables, constraints, indexes and updated_at triggers
│   │   └── init.ts                 # runs schema.sql (npm run db:init)
│   ├── types/
│   │   └── express.d.ts            # adds req.user to the Express Request type
│   ├── middleware/
│   │   ├── auth.middleware.ts      # verifies the JWT, checks roles (401 / 403)
│   │   ├── validate.middleware.ts  # Zod validation of body, params and query (400)
│   │   ├── notFound.middleware.ts  # unknown routes (404)
│   │   └── error.middleware.ts     # centralized error handler
│   ├── utils/
│   │   ├── AppError.ts             # custom error class with status code
│   │   ├── sendResponse.ts         # standard success response
│   │   ├── withTransaction.ts      # BEGIN / COMMIT / ROLLBACK helper
│   │   └── common.validation.ts    # shared :id param schema
│   ├── routes/
│   │   └── index.ts                # mounts /auth, /events and /bookings under /api/v1
│   └── modules/
│       ├── auth/
│       │   ├── auth.route.ts       # POST /signup, POST /login
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts     # bcrypt hashing, JWT signing
│       │   ├── auth.validation.ts  # Zod schemas
│       │   └── auth.interface.ts   # UserRow, UserRole, JwtPayload types
│       ├── event/
│       │   ├── event.route.ts      # POST, GET, GET /:id, PATCH /:id, DELETE /:id
│       │   ├── event.controller.ts
│       │   ├── event.service.ts    # SQL queries, seat recalculation, delete rules
│       │   ├── event.validation.ts # Zod schemas
│       │   └── event.interface.ts  # EventRow type
│       └── booking/
│           ├── booking.route.ts    # POST, GET, PATCH /:id/cancel
│           ├── booking.controller.ts
│           ├── booking.service.ts  # booking and cancel transactions with row locks
│           ├── booking.validation.ts # Zod schemas
│           └── booking.interface.ts  # BookingRow type
├── .env.example                    # environment variable names (no values)
├── .gitignore
├── .nvmrc                          # Node.js version (24)
├── package-lock.json
├── package.json                    # scripts and dependencies
├── README.md
├── tsconfig.json                   # TypeScript config (strict: true)
├── tsup.config.ts                  # build config: src/server.ts → dist/server.js
└── vercel.json                     # Vercel deployment config (serves dist/server.js)
```

Request flow: `route → auth middleware → validate middleware → controller → service (SQL) → sendResponse`. Any error goes to `error.middleware.ts`.

## Getting started

Requirements: Node.js 22.x or 24.x, and a PostgreSQL database (for example NeonDB).

1. Clone the repository and install packages:

   ```bash
   git clone https://github.com/kouser-ahamed/eventhive-server.git
   cd eventhive-server
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the values (see the next section).

3. Create the tables (run once):

   ```bash
   npm run db:init
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   The API runs at `http://localhost:5000` (or the `PORT` you set).

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the server with auto-reload (tsx) |
| `npm run typecheck` | Type-checks the project with `tsc --noEmit` |
| `npm run db:init` | Creates the tables, indexes and triggers from `src/db/schema.sql` |
| `npm run build` | Builds `dist/server.js` with tsup |
| `npm start` | Runs the built server |

## Environment variables

`.env.example`:

```env
PORT=
DATABASE_URL=
JWT_SECRET=
NODE_ENV=
JWT_EXPIRES_IN=
```

| Variable | Required | Example | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Server port. Defaults to `5000`. |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host/db?sslmode=require` | PostgreSQL connection string |
| `JWT_SECRET` | Yes | a long random string | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | Yes | `7d` | Token lifetime |
| `NODE_ENV` | No | `development` | Environment name |

The server stops at startup with a clear message if a required variable is missing.

## API documentation

Base URL: `https://eventhive-server-hazel.vercel.app/api/v1`

### Authentication

Protected endpoints read the token from the `Authorization` header. Both formats work:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- Missing, malformed, expired or invalid token → `401`
- Valid token but wrong role → `403`
- For endpoints with an `:id`, the resource is checked first (`404`), then ownership (`403`).

### Response format

Success:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

`errors` appears only for validation failures. Responses never contain stack traces, SQL errors or passwords.

### Endpoints

| # | Method | Path | Access |
|---|---|---|---|
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | `organizer` |
| 4 | `GET` | `/events` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer who created the event |
| 7 | `DELETE` | `/events/:id` | Organizer who created the event |
| 8 | `POST` | `/bookings` | `attendee` or `organizer` |
| 9 | `GET` | `/bookings` | Any logged-in user |
| 10 | `PATCH` | `/bookings/:id/cancel` | User who owns the booking |

---

#### 1. User registration

`POST /api/v1/auth/signup` · Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Success `201 Created`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure · `409` email already registered

---

#### 2. User login

`POST /api/v1/auth/login` · Public

Request body:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure · `401` invalid email or password (the same message for both)

---

#### 3. Create event

`POST /api/v1/events` · `organizer` only · Header: `Authorization`

`organizer_id` is taken from the token, never from the body. `available_seats` starts equal to `total_seats`.

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

Success `201 Created`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure · `401` missing or invalid token · `403` caller is not an organizer

---

#### 4. Get all events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · Public

- `search` (optional): case-insensitive partial match on `title` or `description`.
- Events are ordered by `created_at`, newest first.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

No results return `200` with `"data": []`.

---

#### 5. Get single event

`GET /api/v1/events/:id` · Public

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id · `404` event not found

---

#### 6. Update event

`PATCH /api/v1/events/:id` · Organizer who created the event · Header: `Authorization`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required. Only the fields in the body change.

- When `total_seats` changes, `available_seats = new total_seats - confirmed tickets sold`. If that would be negative, the request fails with `400`.
- Without `total_seats` in the body, `available_seats` stays the same.
- A new `price` applies only to future bookings.

Request body:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body, or `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

#### 7. Delete event

`DELETE /api/v1/events/:id` · Organizer who created the event · Header: `Authorization`

An event with `confirmed` bookings cannot be deleted. Its `cancelled` bookings are deleted with it.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

#### 8. Book event tickets

`POST /api/v1/bookings` · `attendee` or `organizer` · Header: `Authorization`

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Rules, in this order:

1. The event must exist (`404`).
2. Organizers cannot book their own events (`403`).
3. The event date must not have passed (`400`).
4. There must be enough `available_seats` (`400`).
5. `total_price = event.price * tickets_booked`. `available_seats` goes down, and the booking is saved as `confirmed`.

Success `201 Created`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats, or event already passed · `401` · `403` organizer booking own event · `404` event not found

---

#### 9. Get user bookings

`GET /api/v1/bookings` · Any logged-in user · Header: `Authorization`

Returns only the caller's bookings, newest first, including cancelled ones.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

No bookings return `200` with `"data": []`.

Errors: `401` missing or invalid token

---

#### 10. Cancel booking

`PATCH /api/v1/bookings/:id/cancel` · User who owns the booking · Header: `Authorization`

Rules, in this order:

1. The booking must exist (`404`) and belong to the caller (`403`).
2. An already cancelled booking returns `409`.
3. A booking cannot be cancelled after the event has started (`400`).
4. The status becomes `cancelled`, and `tickets_booked` is added back to the event's `available_seats`.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already started · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## HTTP status codes

| Code | When |
|---|---|
| `200` | Successful `GET`, `PATCH`, `DELETE` |
| `201` | Successful signup, event creation, booking |
| `400` | Validation failure, invalid id, insufficient seats, past event, `total_seats` below tickets sold, delete blocked by confirmed bookings |
| `401` | Missing, malformed, expired or invalid token; wrong email or password |
| `403` | Wrong role, organizer booking own event, acting on another user's resource |
| `404` | Event, booking or route not found |
| `409` | Email already registered, booking already cancelled |
| `500` | Unexpected server error |

## Database schema

| Table | Columns |
|---|---|
| `users` | `id`, `name`, `email` (unique), `password` (bcrypt hash), `role` (`attendee` or `organizer`, default `attendee`), `created_at`, `updated_at` |
| `events` | `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (`NUMERIC(10,2)`, ≥ 0), `organizer_id` → `users.id`, `created_at`, `updated_at` |
| `bookings` | `id`, `event_id` → `events.id` (cascade delete), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price` (`NUMERIC(10,2)`), `status` (`confirmed` or `cancelled`, default `confirmed`), `created_at`, `updated_at` |

The full SQL is in [`src/db/schema.sql`](src/db/schema.sql).

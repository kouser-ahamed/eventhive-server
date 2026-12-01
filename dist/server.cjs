
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);

// src/app.ts
var import_express5 = __toESM(require("express"), 1);

// src/routes/index.ts
var import_express4 = require("express");

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
};

// src/middleware/validate.middleware.ts
var validate = (schemas) => {
  return (req, res, next) => {
    const errors = [];
    for (const part of ["params", "query", "body"]) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length ? issue.path.join(".") : part,
            message: issue.message
          });
        }
        continue;
      }
      if (part === "body") {
        req.body = result.data;
      } else {
        res.locals[part] = result.data;
      }
    }
    if (errors.length) {
      throw new AppError(400, "Validation Error", errors);
    }
    next();
  };
};

// src/utils/sendResponse.ts
var sendResponse = (res, statusCode, message, data) => {
  res.status(statusCode).json({ success: true, message, data });
};

// src/modules/auth/auth.service.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_config = require("dotenv/config");
var required = (key) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};
var env = {
  PORT: Number(process.env.PORT) || 5e3,
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: required("JWT_EXPIRES_IN"),
  NODE_ENV: process.env.NODE_ENV ?? "development"
};

// src/config/db.ts
var pool = new import_pg.Pool({ connectionString: env.DATABASE_URL });
pool.on("error", (err) => {
  console.error("Idle client error", err);
});

// src/modules/auth/auth.service.ts
var SALT_ROUNDS = 10;
var DUMMY_HASH = import_bcrypt.default.hashSync("dummy-password", SALT_ROUNDS);
var signup = async ({ name, email, password, role }) => {
  const existing = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1)", [
    email
  ]);
  if (existing.rowCount) {
    throw new AppError(409, "Email already registered");
  }
  const hashedPassword = await import_bcrypt.default.hash(password, SALT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );
  return result.rows[0];
};
var login = async ({ email, password }) => {
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE LOWER(email) = LOWER($1)",
    [email]
  );
  const user = result.rows[0];
  const passwordMatches = await import_bcrypt.default.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }
  const payload = { id: user.id, role: user.role };
  const token = import_jsonwebtoken.default.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  };
};
var authService = { signup, login };

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res) => {
  const user = await authService.signup(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};
var login2 = async (req, res) => {
  const result = await authService.login(req.body);
  sendResponse(res, 200, "Login successful", result);
};
var authController = { signup: signup2, login: login2 };

// src/modules/auth/auth.validation.ts
var import_zod = require("zod");
var signupSchema = import_zod.z.object({
  name: import_zod.z.string().trim().min(1, "Name is required").max(255),
  email: import_zod.z.email().max(255),
  password: import_zod.z.string().min(1, "Password is required"),
  role: import_zod.z.enum(["attendee", "organizer"]).default("attendee")
});
var loginSchema = import_zod.z.object({
  email: import_zod.z.email(),
  password: import_zod.z.string().min(1, "Password is required")
});

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", validate({ body: signupSchema }), authController.signup);
router.post("/login", validate({ body: loginSchema }), authController.login);
var authRoutes = router;

// src/modules/booking/booking.route.ts
var import_express2 = require("express");

// src/middleware/auth.middleware.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var auth = (...roles) => {
  return (req, _res, next) => {
    const header = req.headers.authorization?.trim();
    const token = header?.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      throw new AppError(401, "Unauthorized: token missing");
    }
    let decoded;
    try {
      decoded = import_jsonwebtoken2.default.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }
    if (typeof decoded !== "object" || !Number.isInteger(decoded.id) || decoded.role !== "attendee" && decoded.role !== "organizer") {
      throw new AppError(401, "Unauthorized: invalid token payload");
    }
    req.user = { id: decoded.id, role: decoded.role };
    if (roles.length && !roles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }
    next();
  };
};

// src/utils/common.validation.ts
var import_zod2 = require("zod");
var MAX_INT = 2147483647;
var idParamSchema = import_zod2.z.object({
  id: import_zod2.z.coerce.number().int().positive().max(MAX_INT)
});

// src/utils/withTransaction.ts
var withTransaction = async (work) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

// src/modules/booking/booking.service.ts
var createBooking = async ({ event_id, tickets_booked }, userId) => withTransaction(async (client) => {
  const eventResult = await client.query(
    "SELECT * FROM events WHERE id = $1 FOR UPDATE",
    [event_id]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id === userId) {
    throw new AppError(403, "Organizers cannot book their own events");
  }
  if (event.date <= /* @__PURE__ */ new Date()) {
    throw new AppError(400, "Cannot book an event that has already passed");
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }
  await client.query(
    "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2",
    [tickets_booked, event_id]
  );
  const bookingResult = await client.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $3::int * $4::numeric)
       RETURNING *`,
    [event_id, userId, tickets_booked, event.price]
  );
  return bookingResult.rows[0];
});
var getUserBookings = async (userId) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title, e.date AS event_date,
            e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at
  }));
};
var cancelBooking = async (id, userId) => withTransaction(async (client) => {
  const bookingResult = await client.query(
    "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
    [id]
  );
  const booking = bookingResult.rows[0];
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError(403, "You can only cancel your own bookings");
  }
  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }
  const eventResult = await client.query(
    "SELECT date FROM events WHERE id = $1 FOR UPDATE",
    [booking.event_id]
  );
  if (eventResult.rows[0].date <= /* @__PURE__ */ new Date()) {
    throw new AppError(400, "Cannot cancel a booking after the event has started");
  }
  const updated = await client.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
    [id]
  );
  await client.query(
    "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
    [booking.tickets_booked, booking.event_id]
  );
  return updated.rows[0];
});
var bookingService = { createBooking, getUserBookings, cancelBooking };

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res) => {
  const booking = await bookingService.createBooking(req.body, req.user.id);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};
var getUserBookings2 = async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};
var cancelBooking2 = async (req, res) => {
  const { id } = res.locals.params;
  const booking = await bookingService.cancelBooking(id, req.user.id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};
var bookingController = { createBooking: createBooking2, getUserBookings: getUserBookings2, cancelBooking: cancelBooking2 };

// src/modules/booking/booking.validation.ts
var import_zod3 = require("zod");
var createBookingSchema = import_zod3.z.object({
  event_id: import_zod3.z.number().int().positive().max(MAX_INT),
  tickets_booked: import_zod3.z.number().int().min(1, "Must be at least 1").max(MAX_INT)
});

// src/modules/booking/booking.route.ts
var router2 = (0, import_express2.Router)();
router2.post(
  "/",
  auth("attendee", "organizer"),
  validate({ body: createBookingSchema }),
  bookingController.createBooking
);
router2.get("/", auth(), bookingController.getUserBookings);
router2.patch(
  "/:id/cancel",
  auth(),
  validate({ params: idParamSchema }),
  bookingController.cancelBooking
);
var bookingRoutes = router2;

// src/modules/event/event.route.ts
var import_express3 = require("express");

// src/modules/event/event.service.ts
var UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var escapeLike = (value) => value.replace(/[\\%_]/g, "\\$&");
var createEvent = async (input, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = input;
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  if (!search) {
    const result2 = await pool.query("SELECT * FROM events ORDER BY created_at DESC");
    return result2.rows;
  }
  const result = await pool.query(
    `SELECT * FROM events
     WHERE title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC`,
    [`%${escapeLike(search)}%`]
  );
  return result.rows;
};
var getEventById = async (id) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }
  const organizer = {
    id: row.organizer_id,
    name: row.organizer_name,
    email: row.organizer_email
  };
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
};
var lockOwnedEvent = async (client, id, userId) => {
  const result = await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [
    id
  ]);
  const event = result.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only modify your own events");
  }
  return event;
};
var updateEvent = async (id, input, userId) => withTransaction(async (client) => {
  await lockOwnedEvent(client, id, userId);
  const setClauses = [];
  const values = [];
  const addSet = (column, value) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };
  for (const column of UPDATABLE_COLUMNS) {
    if (input[column] !== void 0) {
      addSet(column, input[column]);
    }
  }
  if (input.total_seats !== void 0) {
    const soldResult = await client.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    const sold = Number(soldResult.rows[0].sold);
    const availableSeats = input.total_seats - sold;
    if (availableSeats < 0) {
      throw new AppError(400, "Total seats cannot be lower than tickets already sold");
    }
    addSet("available_seats", availableSeats);
  }
  values.push(id);
  const result = await client.query(
    `UPDATE events
       SET ${setClauses.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
    values
  );
  return result.rows[0];
});
var deleteEvent = async (id, userId) => withTransaction(async (client) => {
  await lockOwnedEvent(client, id, userId);
  const confirmed = await client.query(
    "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [id]
  );
  if (confirmed.rowCount) {
    throw new AppError(400, "Cannot delete event with confirmed bookings");
  }
  await client.query("DELETE FROM events WHERE id = $1", [id]);
});
var eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user.id);
  sendResponse(res, 201, "Event created successfully", event);
};
var getAllEvents2 = async (_req, res) => {
  const { search } = res.locals.query;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, "Events retrieved successfully", events);
};
var getEventById2 = async (_req, res) => {
  const { id } = res.locals.params;
  const event = await eventService.getEventById(id);
  sendResponse(res, 200, "Event retrieved successfully", event);
};
var updateEvent2 = async (req, res) => {
  const { id } = res.locals.params;
  const event = await eventService.updateEvent(id, req.body, req.user.id);
  sendResponse(res, 200, "Event updated successfully", event);
};
var deleteEvent2 = async (req, res) => {
  const { id } = res.locals.params;
  await eventService.deleteEvent(id, req.user.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getEventById: getEventById2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.validation.ts
var import_zod4 = require("zod");
var MAX_PRICE = 9999999999e-2;
var requiredText = (label, maxLength) => {
  const field = import_zod4.z.string().trim().min(1, `${label} is required`);
  return maxLength ? field.max(maxLength) : field;
};
var ISO_WITHOUT_TIMEZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
var toDate = (value) => new Date(ISO_WITHOUT_TIMEZONE.test(value) ? `${value}Z` : value);
var dateField = import_zod4.z.string().trim().refine((value) => !Number.isNaN(toDate(value).getTime()), "Invalid date").transform(toDate);
var createEventSchema = import_zod4.z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description"),
  category: requiredText("Category", 100),
  date: dateField,
  location: requiredText("Location", 255),
  total_seats: import_zod4.z.number().int().positive().max(MAX_INT),
  price: import_zod4.z.number().min(0).max(MAX_PRICE)
});
var updateEventSchema = createEventSchema.partial().refine((body) => Object.keys(body).length > 0, "At least one field is required to update");
var listEventsQuerySchema = import_zod4.z.object({
  search: import_zod4.z.string().trim().optional()
});

// src/modules/event/event.route.ts
var router3 = (0, import_express3.Router)();
router3.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent
);
router3.get("/", validate({ query: listEventsQuerySchema }), eventController.getAllEvents);
router3.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);
router3.patch(
  "/:id",
  auth("organizer"),
  validate({ params: idParamSchema, body: updateEventSchema }),
  eventController.updateEvent
);
router3.delete(
  "/:id",
  auth("organizer"),
  validate({ params: idParamSchema }),
  eventController.deleteEvent
);
var eventRoutes = router3;

// src/routes/index.ts
var router4 = (0, import_express4.Router)();
router4.use("/auth", authRoutes);
router4.use("/events", eventRoutes);
router4.use("/bookings", bookingRoutes);
var routes_default = router4;

// src/middleware/notFound.middleware.ts
var notFound = (_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

// src/middleware/error.middleware.ts
var pgErrors = {
  "23505": { statusCode: 409, message: "Resource already exists" },
  "22P02": { statusCode: 400, message: "Invalid input" },
  "23514": { statusCode: 400, message: "Value violates a database rule" },
  "22003": { statusCode: 400, message: "Numeric value out of range" },
  "23503": { statusCode: 404, message: "Related resource not found" },
  "22001": { statusCode: 400, message: "Value too long" },
  "22007": { statusCode: 400, message: "Invalid date" },
  "22008": { statusCode: 400, message: "Date out of range" }
};
var isBodyParserError = (err) => typeof err === "object" && err !== null && "type" in err && "status" in err && typeof err.status === "number" && err.status >= 400 && err.status < 500;
var errorHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors;
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (isBodyParserError(err)) {
    statusCode = err.status;
    message = err.type === "entity.parse.failed" ? "Invalid JSON body" : err.type === "entity.too.large" ? "Request body too large" : "Invalid request body";
  } else if (typeof err?.code === "string" && pgErrors[err.code]) {
    ({ statusCode, message } = pgErrors[err.code]);
  }
  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  } else {
    console.error(`[${req.method} ${req.originalUrl}] ${statusCode} ${message}`);
  }
  res.status(statusCode).json({
    success: false,
    message,
    ...errors && { errors }
  });
};

// src/app.ts
var app = (0, import_express5.default)();
app.disable("x-powered-by");
app.use(import_express5.default.json());
app.get("/", (_req, res) => {
  res.json({ success: true, message: "EventHive server is running" });
});
app.use("/api/v1", routes_default);
app.use(notFound);
app.use(errorHandler);
var app_default = app;

// src/server.ts
app_default.listen(env.PORT, () => {
  console.log(`EventHive server running on port ${env.PORT}`);
});
var server_default = app_default;
//# sourceMappingURL=server.cjs.map
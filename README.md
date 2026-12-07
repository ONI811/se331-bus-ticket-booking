# Member 3 — SE331 Bus Ticket Booking

**Assigned features:** F5 — Book a seat; F6 — Cancel and refund

See [OWNERSHIP.md](./OWNERSHIP.md) for exact file ownership, responsibilities and merge rules.

# SE331 Bus Ticket Booking System

Full-stack implementation of the **Team 1: Bus Ticket Booking** task in the Daffodil International University SE331 Lab Final sheet.

## Stack
- Frontend: React, Vite, React Router, Lucide icons
- Backend: Node.js, Express
- Database: SQLite (`better-sqlite3`)
- Authentication: bcryptjs password hashing + JWT
- Shared-team mode: switchable stub authentication middleware using `X-User-Id`

## Requirements
- Node.js 20 LTS (recommended; Node 18.18+ should also work)
- npm 9+
- VS Code (recommended)

## Run the complete project

1. Extract this ZIP file.
2. Open the extracted `se331-bus-ticket-booking` folder in VS Code.
3. Open a terminal in that folder.
4. Install all workspace dependencies:

   ```bash
   npm install
   ```

5. Copy `.env.example` to `.env`. On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS/Linux:

   ```bash
   cp .env.example .env
   ```

6. Seed the database with the admin, two passengers, routes and trips:

   ```bash
   npm run seed
   ```

7. Start backend and frontend together:

   ```bash
   npm run dev
   ```

8. Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

The API runs at `http://localhost:4000`; the Vite development server proxies `/api` requests to it.

## Demo accounts

All demo accounts use the password `Password123!`.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bus.com` | `Password123!` |
| Passenger | `rahim@example.com` | `Password123!` |
| Passenger | `karim@example.com` | `Password123!` |

The seed script resets the demo records when run again. Do not run it after creating work you want to preserve.

## Shared team skeleton / stub login

The lab sheet asks the team to create the shared repository, schema and seed data first, then allow each member to work without waiting for the real login implementation.

This project includes that development mode in one middleware file:

- Default `AUTH_MODE=jwt`: real JWT authentication and role checks.
- Set `AUTH_MODE=stub` in `.env`: the middleware reads `X-User-Id` (or its documented default current user). Seed IDs are admin `1`, passenger `2`, passenger `3`.
- In stub mode, requests can be tested without logging in. Example:

  ```bash
  curl -H "X-User-Id: 2" http://localhost:4000/api/auth/me
  ```

The switch is centralized in `server/src/middleware/auth.js`. Switch back to `AUTH_MODE=jwt` for the integrated application.

## Features implemented from the sheet

### Shared skeleton
- Shared repo/folder structure and SQLite schema.
- Tables for users, routes, trips and bookings.
- Seed script: one admin, two normal users, sample routes and future trips.
- Stub login middleware and a single integration point for JWT authentication.

### F1 — Signup and login with lockout
- Register with name, unique email and password of at least 8 characters.
- Passwords stored as bcrypt hashes.
- Login returns a JWT.
- After 3 consecutive failed attempts, login is locked for 30 seconds.
- A successful login resets the failed-attempt counter.
- Lockout state is stored in the users table.

### F2 — Role-based access
- Roles: `admin` and `passenger`.
- Only admin can create, edit or delete routes and trips.
- Passenger requests to protected admin endpoints return HTTP 403.

### F3 — Trip management (admin)
- Create trips with a route, future departure, positive price and 1–40 seats.
- A trip with active bookings cannot be deleted.
- Total seats cannot be reduced below active bookings.
- Route create/edit/delete is included; routes with trips cannot be deleted.

### F4 — Trip search
- Search by from city, to city and date.
- Future trips only.
- Sorted by departure time.
- Five trips per page, with previous/next navigation.
- Available seats are returned by the API.

### F5 — Book a seat
- Seat number must be within the trip's total seats.
- A seat cannot be booked twice on the same trip.
- A passenger can book at most four seats per trip.
- Seat allocation is done in a database transaction.

### F6 — Cancel and refund
- Passenger can cancel only their own booking.
- Cancellation cannot happen twice.
- More than 24 hours before departure: 100% refund.
- From 2 hours through 24 hours before departure: 50% refund.
- Less than 2 hours: cancellation rejected.
- Cancelled seats become available again.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/signup` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/routes` | Authenticated |
| POST/PUT/DELETE | `/api/routes` | Admin |
| GET | `/api/trips` | Authenticated |
| GET | `/api/trips/:id` | Authenticated |
| POST/PUT/DELETE | `/api/trips` | Admin |
| POST | `/api/bookings` | Passenger |
| GET | `/api/bookings/mine` | Passenger |
| POST | `/api/bookings/:bookingRef/cancel` | Owner passenger |

For POST/PUT routes and trips, the request bodies are validated by the backend. See `server/src/routes/` for exact fields.

## Production build

```bash
npm run build
npm start
```

The frontend build is generated in `client/dist`. For deployment, serve that static directory from a web server or configure Express/static hosting and set the production client origin.

## Important security / academic notes
- The default integrated mode is JWT, not stub mode.
- The frontend never decides authorization: admin permissions are enforced by the API.
- Passwords are hashed on the server with bcrypt.
- Booking uses a SQLite transaction and a unique active-seat index to avoid duplicate seat allocation.
- Use a strong, private `JWT_SECRET` in `.env` before deployment.
- This is a local academic project, not a production ticketing platform. For production, use HTTPS, secure rate limiting, robust account recovery, database backups and stronger operational monitoring.

## Troubleshooting (macOS / Node version)
- `better-sqlite3` fails to install on very new Node versions (e.g. Node 26). Use **Node 20 LTS**: `nvm install 20 && nvm use 20`.
- Do not keep spaces in the project folder name (e.g. `Bus Ticket Booking `); the native build breaks on them. Use `bus-ticket-booking`.
- On macOS use `cp .env.example .env` (not `Copy-Item`).

## Troubleshooting (macOS / Node version)
- `better-sqlite3` fails to install on very new Node versions (e.g. Node 26). Use **Node 20 LTS**: `nvm install 20 && nvm use 20`.
- Do not keep spaces in the project folder name (e.g. `Bus Ticket Booking `); the native build breaks on them. Use `bus-ticket-booking`.
- On macOS use `cp .env.example .env` (not `Copy-Item`).

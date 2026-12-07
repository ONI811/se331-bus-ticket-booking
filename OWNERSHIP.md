# Member 2 — Assigned Work

**Assigned features:** F3 — Trip management (admin); F4 — Trip search

This is a complete runnable copy of the shared project so this member can install, run and test locally. The feature ownership below identifies which modules this member should implement/change and submit. Do not merge the entire project copy over another member's work; merge only the owned feature changes.

## Owned backend files
- `server/src/routes/trips.js`
- `server/src/routes/routes.js`
- `server/src/routes/admin.js (admin summary data used by dashboard)`

## Owned frontend areas
- client/src/App.jsx (AdminTrips, AdminRoutes, PassengerTrips, TripCard)
- client/src/App.jsx (Dashboard upcoming-trip list, shared trip navigation)

## Responsibilities
- Own admin create/edit/delete trip rules and route support; enforce future departure, positive price, 1–40 seats, active-booking deletion guard and seat-capacity reduction guard.
- Own passenger trip search by origin, destination and date; return future trips sorted by departure, 5 per page, with previous/next pagination.
- Preserve the trip API fields used by Member 3: id, route_id, from_city, to_city, departure_at, price, total_seats, seats_left, booked_seats.

## Shared files — coordinate before editing
- `server/src/db.js` — common SQLite schema. Keep table names/columns consistent across all members.
- `server/src/seed.js` — shared sample data. **Do not customize this file independently.** The seed script in all three member packages is identical.
- `server/src/index.js` — mounts all API routers; coordinate any changes.
- `client/src/styles.css`, `client/src/main.jsx`, `client/index.html`, `client/vite.config.js` — shared frontend foundation.
- Root `package.json`, `client/package.json`, `server/package.json`, `.env.example` — shared setup.

## Run locally
From this folder (`se331-bus-ticket-booking`):
```bash
npm install
```
Copy `.env.example` to `.env`, then run:
```bash
npm run seed
npm run dev
```
Open `http://localhost:5173`.

Demo accounts (same across all packages):
- Admin: `admin@bus.com` / `Password123!`
- Passenger: `rahim@example.com` / `Password123!`
- Passenger: `karim@example.com` / `Password123!`

## Merge contract
Submit your owned backend/frontend changes plus a short note of changed API fields. The team integrates the three feature branches into the single combined project and runs `npm run seed` once against the shared schema.

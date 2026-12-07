# Member 3 — Assigned Work

**Assigned features:** F5 — Book a seat; F6 — Cancel and refund

This is a complete runnable copy of the shared project so this member can install, run and test locally. The feature ownership below identifies which modules this member should implement/change and submit. Do not merge the entire project copy over another member's work; merge only the owned feature changes.

## Owned backend files
- `server/src/routes/bookings.js`

## Owned frontend areas
- client/src/App.jsx (SeatBooking, MyBookings)
- client/src/App.jsx (TripCard booking navigation into /trips/:id/seats)

## Responsibilities
- Own passenger seat selection and booking creation; validate seat range, prevent duplicate active seats, and enforce a maximum of 4 active seats per passenger per trip.
- Own cancellation/refund rules: only own booking, no second cancellation, 100% refund when more than 24 hours remain, 50% from 2 to 24 hours, reject below 2 hours, release the seat.
- Use the trip API and authenticated req.user contract supplied by Members 1 and 2.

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

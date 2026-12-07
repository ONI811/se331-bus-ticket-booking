import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");
dotenv.config({ path: path.join(projectRoot, ".env") });
const configured = process.env.DB_FILE || "./server/data/bus_booking.sqlite";
const dbPath = path.isAbsolute(configured) ? configured : path.resolve(projectRoot, configured);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'passenger' CHECK(role IN ('admin','passenger')),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_city TEXT NOT NULL,
  to_city TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(lower(from_city) <> lower(to_city)),
  UNIQUE(from_city, to_city)
);

CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE RESTRICT,
  departure_at TEXT NOT NULL,
  price REAL NOT NULL CHECK(price > 0),
  total_seats INTEGER NOT NULL CHECK(total_seats BETWEEN 1 AND 40),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_ref TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE RESTRICT,
  seat_no INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'booked' CHECK(status IN ('booked','cancelled')),
  booked_at TEXT NOT NULL DEFAULT (datetime('now')),
  cancelled_at TEXT,
  refund_amount REAL NOT NULL DEFAULT 0,
  UNIQUE(booking_ref, seat_no)
);

CREATE INDEX IF NOT EXISTS idx_trips_departure ON trips(departure_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_trip ON bookings(trip_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_seat
ON bookings(trip_id, seat_no) WHERE status = 'booked';
`);

export function tripSelectSql() {
  return `
    SELECT t.id, t.route_id, r.from_city, r.to_city, t.departure_at, t.price,
      t.total_seats,
      (SELECT COUNT(*) FROM bookings b WHERE b.trip_id=t.id AND b.status='booked') AS active_bookings,
      (t.total_seats - (SELECT COUNT(*) FROM bookings b WHERE b.trip_id=t.id AND b.status='booked')) AS seats_left
    FROM trips t JOIN routes r ON r.id=t.route_id
  `;
}

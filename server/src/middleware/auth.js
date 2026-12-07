import jwt from "jsonwebtoken";
import { db } from "../db.js";

const JWT_SECRET = process.env.JWT_SECRET || "development-only-change-this-secret";

// Shared-team stub identity. Seeded IDs: 1=admin, 2=passenger, 3=passenger.
// When AUTH_MODE=stub, X-User-Id can select the current seeded user.
const current_user = { id: 1, name: "System Administrator", email: "admin@bus.com", role: "admin" };

export function authenticate(req, res, next) {
  if ((process.env.AUTH_MODE || "jwt").toLowerCase() === "stub") {
    const requestedId = Number(req.header("X-User-Id") || current_user.id);
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(requestedId);
    if (!user) return res.status(401).json({ error: "Unknown stub user. Run npm run seed." });
    req.user = user;
    return next();
  }

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentication required." });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(payload.sub);
    if (!user) return res.status(401).json({ error: "Account not found." });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session. Please sign in again." });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: this action requires an authorized role." });
    }
    next();
  };
}

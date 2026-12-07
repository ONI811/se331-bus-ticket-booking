import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
const SECRET = process.env.JWT_SECRET || "development-only-change-this-secret";
const EXPIRES = process.env.JWT_EXPIRES_IN || "8h";

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: EXPIRES });
}
function publicUser(user) {
  return { id:user.id, name:user.name, email:user.email, role:user.role, created_at:user.created_at };
}

router.post("/signup", (req,res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2) return res.status(400).json({error:"Name must contain at least 2 characters."});
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({error:"Enter a valid email address."});
  if (password.length < 8) return res.status(400).json({error:"Password must be at least 8 characters."});
  if (db.prepare("SELECT id FROM users WHERE email=?").get(email)) return res.status(409).json({error:"Email is already registered."});
  const hash = bcrypt.hashSync(password, 12);
  const result = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'passenger')").run(name,email,hash);
  const user = db.prepare("SELECT id,name,email,role,created_at FROM users WHERE id=?").get(result.lastInsertRowid);
  return res.status(201).json({token:tokenFor(user),user});
});

router.post("/login", (req,res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
  if (!user) return res.status(401).json({error:"Invalid email or password."});

  if (user.locked_until) {
    const remaining = Math.ceil((new Date(user.locked_until).getTime()-Date.now())/1000);
    if (remaining > 0) return res.status(423).json({error:"Account locked after 3 failed attempts.",retryAfter:remaining});
  }

  const valid = bcrypt.compareSync(password,user.password_hash);
  if (!valid) {
    const attempts = user.locked_until ? 0 : user.failed_attempts;
    const next = attempts + 1;
    if (next >= 3) {
      const until = new Date(Date.now()+30000).toISOString();
      db.prepare("UPDATE users SET failed_attempts=0,locked_until=? WHERE id=?").run(until,user.id);
      return res.status(423).json({error:"3 failed logins. Account locked for 30 seconds.",retryAfter:30});
    }
    db.prepare("UPDATE users SET failed_attempts=?,locked_until=NULL WHERE id=?").run(next,user.id);
    return res.status(401).json({error:`Invalid email or password. ${3-next} attempt(s) remaining.`});
  }

  db.prepare("UPDATE users SET failed_attempts=0,locked_until=NULL WHERE id=?").run(user.id);
  const safe = publicUser(user);
  return res.json({token:tokenFor(safe),user:safe});
});

router.get("/me", authenticate, (req,res) => res.json({user:req.user}));
export default router;

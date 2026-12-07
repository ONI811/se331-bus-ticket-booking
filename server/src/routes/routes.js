import { Router } from "express";
import { db } from "../db.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/", (req,res) => {
  const routes = db.prepare("SELECT id,from_city,to_city,created_at FROM routes ORDER BY from_city,to_city").all();
  res.json({routes});
});

router.post("/", requireRole("admin"), (req,res) => {
  const from = String(req.body.from_city||"").trim();
  const to = String(req.body.to_city||"").trim();
  if (!from || !to || from.toLowerCase()===to.toLowerCase()) return res.status(400).json({error:"Provide two different city names."});
  try {
    const result = db.prepare("INSERT INTO routes(from_city,to_city) VALUES(?,?)").run(from,to);
    res.status(201).json({route:db.prepare("SELECT * FROM routes WHERE id=?").get(result.lastInsertRowid)});
  } catch(e) { res.status(409).json({error:"This route already exists."}); }
});

router.put("/:id", requireRole("admin"), (req,res) => {
  const id=Number(req.params.id), from=String(req.body.from_city||"").trim(), to=String(req.body.to_city||"").trim();
  if (!from || !to || from.toLowerCase()===to.toLowerCase()) return res.status(400).json({error:"Provide two different city names."});
  const found=db.prepare("SELECT id FROM routes WHERE id=?").get(id);
  if(!found)return res.status(404).json({error:"Route not found."});
  try { db.prepare("UPDATE routes SET from_city=?,to_city=? WHERE id=?").run(from,to,id); res.json({route:db.prepare("SELECT * FROM routes WHERE id=?").get(id)}); }
  catch { res.status(409).json({error:"This route already exists."}); }
});

router.delete("/:id", requireRole("admin"), (req,res) => {
  const id=Number(req.params.id);
  if(!db.prepare("SELECT id FROM routes WHERE id=?").get(id))return res.status(404).json({error:"Route not found."});
  if(db.prepare("SELECT id FROM trips WHERE route_id=?").get(id))return res.status(409).json({error:"Cannot delete a route that is used by trips."});
  db.prepare("DELETE FROM routes WHERE id=?").run(id);
  res.json({message:"Route deleted."});
});
export default router;

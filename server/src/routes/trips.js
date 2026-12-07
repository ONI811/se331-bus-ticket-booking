import { Router } from "express";
import { db, tripSelectSql } from "../db.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router=Router();
router.use(authenticate);

function validTrip(body) {
  const route_id=Number(body.route_id), price=Number(body.price), total_seats=Number(body.total_seats);
  const departure_at=new Date(body.departure_at);
  if(!Number.isInteger(route_id)||!db.prepare("SELECT id FROM routes WHERE id=?").get(route_id))return "Select a valid route.";
  if(!body.departure_at||Number.isNaN(departure_at.getTime())||departure_at<=new Date())return "Departure must be in the future.";
  if(!Number.isFinite(price)||price<=0)return "Price must be greater than 0.";
  if(!Number.isInteger(total_seats)||total_seats<1||total_seats>40)return "Total seats must be between 1 and 40.";
  return null;
}
function withSeats(row) { return row ? {...row,seats_left:Number(row.seats_left),active_bookings:Number(row.active_bookings)} : row; }

router.get("/",(req,res)=>{
  const from=String(req.query.from||"").trim(),to=String(req.query.to||"").trim(),date=String(req.query.date||"").trim();
  const includePast=req.query.include_past==="true" && req.user.role==="admin";
  const page=Math.max(1,Number.parseInt(req.query.page||"1",10)||1);
  const limit=Math.min(100,Math.max(1,Number.parseInt(req.query.limit||"5",10)||5));
  const where=[],params=[];
  if(!includePast){where.push("t.departure_at > ?");params.push(new Date().toISOString());}
  if(from){where.push("lower(r.from_city) LIKE ?");params.push(`%${from.toLowerCase()}%`);}
  if(to){where.push("lower(r.to_city) LIKE ?");params.push(`%${to.toLowerCase()}%`);}
  if(date){where.push("date(t.departure_at)=date(?)");params.push(date);}
  const clause=where.length?`WHERE ${where.join(" AND ")}`:"";
  const base=tripSelectSql();
  const total=db.prepare(`SELECT COUNT(*) AS total FROM trips t JOIN routes r ON r.id=t.route_id ${clause}`).get(...params).total;
  const rows=db.prepare(`${base} ${clause} ORDER BY t.departure_at ASC LIMIT ? OFFSET ?`).all(...params,limit,(page-1)*limit).map(withSeats);
  res.json({items:rows,total,page,limit,pages:Math.max(1,Math.ceil(total/limit))});
});

router.get("/:id",(req,res)=>{
  const trip=withSeats(db.prepare(`${tripSelectSql()} WHERE t.id=?`).get(Number(req.params.id)));
  if(!trip)return res.status(404).json({error:"Trip not found."});
  const booked=db.prepare("SELECT seat_no FROM bookings WHERE trip_id=? AND status='booked' ORDER BY seat_no").all(trip.id).map(x=>x.seat_no);
  res.json({trip:{...trip,booked_seats:booked}});
});

router.post("/",requireRole("admin"),(req,res)=>{
  const error=validTrip(req.body);if(error)return res.status(400).json({error});
  const result=db.prepare("INSERT INTO trips(route_id,departure_at,price,total_seats) VALUES(?,?,?,?)")
    .run(Number(req.body.route_id),new Date(req.body.departure_at).toISOString(),Number(req.body.price),Number(req.body.total_seats));
  res.status(201).json({trip:withSeats(db.prepare(`${tripSelectSql()} WHERE t.id=?`).get(result.lastInsertRowid))});
});

router.put("/:id",requireRole("admin"),(req,res)=>{
  const id=Number(req.params.id),existing=db.prepare("SELECT * FROM trips WHERE id=?").get(id);
  if(!existing)return res.status(404).json({error:"Trip not found."});
  const error=validTrip(req.body);if(error)return res.status(400).json({error});
  const active=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE trip_id=? AND status='booked'").get(id).n;
  if(Number(req.body.total_seats)<active)return res.status(409).json({error:`Total seats cannot be reduced below ${active} active bookings.`});
  db.prepare("UPDATE trips SET route_id=?,departure_at=?,price=?,total_seats=? WHERE id=?")
    .run(Number(req.body.route_id),new Date(req.body.departure_at).toISOString(),Number(req.body.price),Number(req.body.total_seats),id);
  res.json({trip:withSeats(db.prepare(`${tripSelectSql()} WHERE t.id=?`).get(id))});
});

router.delete("/:id",requireRole("admin"),(req,res)=>{
  const id=Number(req.params.id),trip=db.prepare("SELECT id FROM trips WHERE id=?").get(id);
  if(!trip)return res.status(404).json({error:"Trip not found."});
  const active=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE trip_id=? AND status='booked'").get(id).n;
  if(active>0)return res.status(409).json({error:"A trip with active bookings cannot be deleted."});
  db.prepare("DELETE FROM bookings WHERE trip_id=?").run(id);
  db.prepare("DELETE FROM trips WHERE id=?").run(id);
  res.json({message:"Trip deleted."});
});
export default router;

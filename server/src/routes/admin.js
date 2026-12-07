import { Router } from "express";
import { db } from "../db.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router=Router();
router.use(authenticate,requireRole("admin"));

router.get("/users", (req,res)=>{
  const users=db.prepare("SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC").all();
  res.json({users});
});
router.get("/summary",(req,res)=>{
  const tripCount=db.prepare("SELECT COUNT(*) n FROM trips").get().n;
  const bookingCount=db.prepare("SELECT COUNT(DISTINCT booking_ref) n FROM bookings").get().n;
  const activeSeats=db.prepare("SELECT COUNT(*) n FROM bookings WHERE status='booked'").get().n;
  const passengerCount=db.prepare("SELECT COUNT(*) n FROM users WHERE role='passenger'").get().n;
  res.json({summary:{tripCount,bookingCount,activeSeats,passengerCount}});
});
export default router;

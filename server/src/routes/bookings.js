import { Router } from "express";
import { randomUUID } from "node:crypto";
import { db } from "../db.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router=Router();
router.use(authenticate,requireRole("passenger"));

router.post("/",(req,res)=>{
  const tripId=Number(req.body.trip_id);
  const seats=Array.isArray(req.body.seat_numbers)?req.body.seat_numbers.map(Number):[];
  if(!Number.isInteger(tripId)||seats.length<1)return res.status(400).json({error:"Select a trip and at least one seat."});
  if(seats.length>4)return res.status(400).json({error:"A passenger can book at most 4 seats per trip."});
  if(seats.some(n=>!Number.isInteger(n))||new Set(seats).size!==seats.length)return res.status(400).json({error:"Seat numbers must be unique whole numbers."});
  const book=db.transaction(()=>{
    const trip=db.prepare("SELECT id,total_seats,price,departure_at FROM trips WHERE id=?").get(tripId);
    if(!trip)throw Object.assign(new Error("Trip not found."),{status:404});
    if(new Date(trip.departure_at)<=new Date())throw Object.assign(new Error("This trip has already departed."),{status:409});
    if(seats.some(n=>n<1||n>trip.total_seats))throw Object.assign(new Error(`Seat numbers must be between 1 and ${trip.total_seats}.`),{status:400});
    const existing=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE trip_id=? AND user_id=? AND status='booked'").get(tripId,req.user.id).n;
    if(existing+seats.length>4)throw Object.assign(new Error("You can have at most 4 active seats booked on this trip."),{status:409});
    const bookingRef=`GB-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0,6).toUpperCase()}`;
    const insert=db.prepare("INSERT INTO bookings(booking_ref,user_id,trip_id,seat_no,status) VALUES(?,?,?,?,'booked')");
    for(const seat of seats){
      try{insert.run(bookingRef,req.user.id,tripId,seat);}
      catch(e){if(String(e.message).includes("unique"))throw Object.assign(new Error(`Seat ${seat} has already been booked. Refresh and choose another seat.`),{status:409});throw e;}
    }
    return {booking_ref:bookingRef,trip_id:tripId,seats,amount:seats.length*trip.price};
  });
  try{res.status(201).json({booking:book()});}
  catch(e){res.status(e.status||500).json({error:e.message||"Booking failed."});}
});

router.get("/mine",(req,res)=>{
  const rows=db.prepare(`
    SELECT b.booking_ref,b.trip_id,b.seat_no,b.status,b.booked_at,b.cancelled_at,b.refund_amount,
      t.departure_at,t.price,r.from_city,r.to_city
    FROM bookings b JOIN trips t ON t.id=b.trip_id JOIN routes r ON r.id=t.route_id
    WHERE b.user_id=? ORDER BY b.booked_at DESC,b.booking_ref,b.seat_no
  `).all(req.user.id);
  res.json({bookings:rows});
});

router.post("/:bookingRef/cancel",(req,res)=>{
  const ref=String(req.params.bookingRef);
  const cancel=db.transaction(()=>{
    const rows=db.prepare("SELECT * FROM bookings WHERE booking_ref=? AND user_id=?").all(ref,req.user.id);
    if(!rows.length)throw Object.assign(new Error("Booking not found or it does not belong to you."),{status:404});
    if(rows.some(b=>b.status!=="booked"))throw Object.assign(new Error("This booking has already been cancelled."),{status:409});
    const trip=db.prepare("SELECT departure_at,price FROM trips WHERE id=?").get(rows[0].trip_id);
    const hours=(new Date(trip.departure_at)-new Date())/3600000;
    if(hours<2)throw Object.assign(new Error("Cancellation rejected: departure is less than 2 hours away."),{status:409});
    const percent=hours>24?100:50;
    const refundPerSeat=trip.price*percent/100;
    const update=db.prepare("UPDATE bookings SET status='cancelled',cancelled_at=?,refund_amount=? WHERE id=? AND status='booked'");
    const now=new Date().toISOString();
    rows.forEach(b=>update.run(now,refundPerSeat,b.id));
    return {booking_ref:ref,refund_percent:percent,refund_amount:refundPerSeat*rows.length,seats_released:rows.map(b=>b.seat_no)};
  });
  try{res.json(cancel());}
  catch(e){res.status(e.status||500).json({error:e.message||"Cancellation failed."});}
});

export default router;

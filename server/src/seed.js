import bcrypt from "bcryptjs";
import { db } from "./db.js";

const seed = db.transaction(() => {
  db.prepare("DELETE FROM bookings").run();
  db.prepare("DELETE FROM trips").run();
  db.prepare("DELETE FROM routes").run();
  db.prepare("DELETE FROM users").run();
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('users','routes','trips','bookings')").run();

  const passwordHash = bcrypt.hashSync("Password123!", 12);
  const addUser = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)");
  addUser.run("System Administrator", "admin@bus.com", passwordHash, "admin");
  addUser.run("Rahim Uddin", "rahim@example.com", passwordHash, "passenger");
  addUser.run("Karim Hasan", "karim@example.com", passwordHash, "passenger");

  const addRoute = db.prepare("INSERT INTO routes(from_city,to_city) VALUES(?,?)");
  const route1 = addRoute.run("Dhaka", "Chattogram").lastInsertRowid;
  const route2 = addRoute.run("Dhaka", "Sylhet").lastInsertRowid;
  const route3 = addRoute.run("Dhaka", "Rajshahi").lastInsertRowid;
  const route4 = addRoute.run("Chattogram", "Dhaka").lastInsertRowid;
  const route5 = addRoute.run("Dhaka", "Khulna").lastInsertRowid;

  const addTrip = db.prepare("INSERT INTO trips(route_id,departure_at,price,total_seats) VALUES(?,?,?,?)");
  const future = (days, hour) => {
    const d = new Date(); d.setDate(d.getDate()+days); d.setHours(hour,0,0,0);
    return d.toISOString();
  };
  addTrip.run(route1, future(1,8), 850, 40);
  addTrip.run(route2, future(2,22), 700, 36);
  addTrip.run(route3, future(3,9), 650, 40);
  addTrip.run(route4, future(4,20), 850, 40);
  addTrip.run(route5, future(5,21), 750, 36);
});
seed();
console.log("Seed complete: 1 admin, 2 passengers, 5 routes and 5 future trips.");
console.log("Demo password for all accounts: Password123!");

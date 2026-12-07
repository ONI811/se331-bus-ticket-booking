import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  Bus, LayoutDashboard, Search, Ticket, Users, LogOut, MapPin, CalendarDays,
  Clock3, Armchair, Plus, Trash2, Pencil, X, CheckCircle2, AlertCircle,
  Menu, ChevronLeft, ChevronRight, ShieldCheck, Route as RouteIcon, LockKeyhole,
  Wallet, RefreshCw
} from "lucide-react";
import { api, getToken, setToken } from "./api";

const money = n => `৳${Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const dateText = value => new Date(value).toLocaleDateString("en-BD", { day:"numeric", month:"short", year:"numeric" });
const dateInput = d => {
  const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
};
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate()+1); return dateInput(d); };

function App() {
  const [user,setUser]=useState(null);
  const [loading,setLoading]=useState(Boolean(getToken()));
  const [toast,setToast]=useState(null);
  const [mobileOpen,setMobileOpen]=useState(false);
  const location=useLocation();
  const navigate=useNavigate();

  const notify=useCallback((message,type="success")=>{
    setToast({message,type});
    window.clearTimeout(notify.timer);
    notify.timer=window.setTimeout(()=>setToast(null),4000);
  },[]);

  const loadMe=useCallback(async()=>{
    if(!getToken()){setLoading(false);return;}
    try { const result=await api("/auth/me"); setUser(result.user); }
    catch { setToken(null); setUser(null); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{loadMe();},[loadMe]);

  const logout=()=>{setToken(null);setUser(null);navigate("/login");notify("Signed out successfully.");};

  if(loading) return <div className="loading-screen"><div className="spinner"/><span>Loading GoBus…</span></div>;
  if(!user) return <AuthPage onAuth={u=>{setUser(u);navigate("/");}} notify={notify}/>;

  const admin=user.role==="admin";
  const nav=[
    {to:"/",label:"Dashboard",icon:LayoutDashboard},
    ...(!admin?[{to:"/trips",label:"Find trips",icon:Search},{to:"/bookings",label:"My bookings",icon:Ticket}]:[]),
    ...(admin?[{to:"/admin/trips",label:"Trip management",icon:Bus},{to:"/admin/routes",label:"Route management",icon:RouteIcon},{to:"/admin/users",label:"Passengers",icon:Users}]:[])
  ];

  return <div className="shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="brand"><span className="brand-mark"><Bus size={22}/></span><span>Go<span>Bus</span></span></div>
      <div className="side-caption">WORKSPACE</div>
      <nav>{nav.map(item=><Link key={item.to} to={item.to} onClick={()=>setMobileOpen(false)} className={`nav-link ${(location.pathname===item.to || (item.to!=="/"&&location.pathname.startsWith(item.to)))?"active":""}`}><item.icon size={18}/>{item.label}</Link>)}</nav>
      <div className="side-bottom"><div className="side-help"><ShieldCheck size={19}/><b>Safe travels</b><small>Your journey, made simple.</small></div><button className="nav-link signout" onClick={logout}><LogOut size={18}/>Sign out</button></div>
    </aside>
    {mobileOpen&&<button className="scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div><small>BUS TICKET BOOKING</small><b>{titleFor(location.pathname)}</b></div><div className="user-chip"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><span><b>{user.name}</b><small>{admin?"Administrator":"Passenger"}</small></span></div></header>
      <div className="content">
        <Routes>
          <Route path="/" element={<Dashboard user={user} notify={notify}/>}/>
          <Route path="/trips" element={<PassengerTrips notify={notify}/>}/>
          <Route path="/trips/:id/seats" element={<SeatBooking user={user} notify={notify}/>}/>
          <Route path="/bookings" element={<MyBookings notify={notify}/>}/>
          <Route path="/admin/trips" element={admin?<AdminTrips notify={notify}/>:<Forbidden/>}/>
          <Route path="/admin/routes" element={admin?<AdminRoutes notify={notify}/>:<Forbidden/>}/>
          <Route path="/admin/users" element={admin?<AdminUsers/>:<Forbidden/>}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
      </div>
      <footer>© {new Date().getFullYear()} GoBus · SE331 Software Engineering Design Capstone Project</footer>
    </main>
    {toast&&<div className={`toast ${toast.type}`}><span>{toast.type==="success"?<CheckCircle2 size={18}/>:<AlertCircle size={18}/>}</span>{toast.message}</div>}
  </div>;
}

function titleFor(path) {
  if(path==="/")return "Dashboard";
  if(path==="/trips")return "Find your trip";
  if(path.includes("/seats"))return "Choose your seats";
  if(path==="/bookings")return "My bookings";
  if(path.includes("/admin/trips"))return "Trip management";
  if(path.includes("/admin/routes"))return "Route management";
  if(path.includes("/admin/users"))return "Passenger directory";
  return "GoBus";
}

function AuthPage({onAuth,notify}) {
  const [mode,setMode]=useState("login"),[name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState("");
  const [busy,setBusy]=useState(false),[lock,setLock]=useState(0);
  useEffect(()=>{if(!lock)return;const t=setInterval(()=>setLock(x=>Math.max(0,x-1)),1000);return()=>clearInterval(t);},[lock]);
  const submit=async e=>{
    e.preventDefault();setBusy(true);
    try{
      const result=await api(mode==="login"?"/auth/login":"/auth/signup",{method:"POST",body:JSON.stringify(mode==="login"?{email,password}:{name,email,password})});
      setToken(result.token);onAuth(result.user);notify(mode==="login"?"Welcome back!":"Account created successfully.");
    }catch(err){
      if(err.status===423)setLock(err.data.retryAfter||30);
      notify(err.message,"error");
    }finally{setBusy(false);}
  };
  return <div className="auth-layout"><section className="auth-visual"><div className="brand light"><span className="brand-mark"><Bus/></span><span>Go<span>Bus</span></span></div><div className="visual-copy"><label>TRAVEL WITH CONFIDENCE</label><h1>Your journey<br/>starts here.</h1><p>Search routes, select your seat and book your next journey in a few simple steps.</p><div>✓ Secure account access</div><div>✓ Easy seat selection</div><div>✓ Clear cancellation policy</div></div><div className="visual-circle"><Bus size={105}/></div></section>
    <section className="auth-panel"><div className="auth-box"><div className="kicker">{mode==="login"?"WELCOME BACK":"GET STARTED"}</div><h2>{mode==="login"?"Sign in to GoBus":"Create your account"}</h2><p className="muted">{mode==="login"?"Enter your account details to continue.":"Register as a passenger to book tickets."}</p>
      <form onSubmit={submit} className="form-stack">{mode==="signup"&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required minLength="2" placeholder="Your full name"/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="name@example.com"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==="signup"?8:1} placeholder={mode==="signup"?"At least 8 characters":"Your password"}/></label>
        {lock>0&&<div className="lock-note"><LockKeyhole size={16}/> Too many attempts. Try again in {lock}s.</div>}
        <button className="btn primary full" disabled={busy||lock>0}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button></form>
      <div className="switch-auth">{mode==="login"?"Don't have an account?":"Already registered?"}<button onClick={()=>setMode(mode==="login"?"signup":"login")}>{mode==="login"?"Create account":"Sign in"}</button></div>
      <div className="demo-box"><b>Demo admin account</b><span>admin@bus.com</span><span>Password123!</span><small>Two passenger demo accounts are also included in the README.</small></div>
    </div></section></div>;
}

function Dashboard({user,notify}) {
  const [data,setData]=useState(null);
  useEffect(()=>{Promise.all([api("/trips?limit=5"),api(user.role==="admin"?"/admin/summary":"/bookings/mine")]).then(([t,b])=>setData({trips:t.items||[],bookings:b.bookings||[],summary:b.summary||null})).catch(e=>notify(e.message,"error"));},[]);
  const admin=user.role==="admin";
  return <div className="stack"><section className="hero"><div><small>{admin?"ADMINISTRATOR OVERVIEW":"PASSENGER OVERVIEW"}</small><h1>{admin?"Manage your bus operations.":`Hello, ${user.name.split(" ")[0]}!`}</h1><p>{admin?"Manage routes, trips and passenger bookings.":"Where would you like to go next? Find a trip and reserve your seat."}</p><Link className="btn white" to={admin?"/admin/trips":"/trips"}>{admin?<><Plus size={16}/> Manage trips</>:<><Search size={16}/> Search trips</>}</Link></div><div className="hero-art"><Bus size={82}/></div></section>
    <div className="stats"><Stat icon={Bus} label={admin?"Total trips":"Available trips"} value={data?.summary?.tripCount??data?.trips.length??"—"}/><Stat icon={Ticket} label={admin?"Bookings":"My bookings"} value={data?.summary?.bookingCount??data?.bookings.length??"—"}/><Stat icon={Armchair} label={admin?"Active seats":"Active bookings"} value={data?.summary?.activeSeats??data?.bookings.filter(x=>x.status==="booked").length??"—"}/><Stat icon={Users} label={admin?"Passengers":"Account type"} value={admin?(data?.summary?.passengerCount??"—"):"Passenger"}/></div>
    <section className="panel"><div className="panel-head"><div><h2>{admin?"Upcoming trips":"Upcoming trips"}</h2><p>Future departures currently listed</p></div><Link to={admin?"/admin/trips":"/trips"} className="text-link">View all <ChevronRight size={16}/></Link></div>
      {!data?<div className="empty">Loading trips…</div>:data.trips.length===0?<div className="empty">No upcoming trips are currently available.</div>:<div className="trip-rows">{data.trips.map(t=><div className="trip-row" key={t.id}><div className="bus-square"><Bus/></div><div className="trip-row-route"><b>{t.from_city} <span>→</span> {t.to_city}</b><small>{dateText(t.departure_at)} · {new Date(t.departure_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small></div><div className="row-price"><b>{money(t.price)}</b><small>{t.seats_left} seats left</small></div></div>)}</div>}
    </section></div>;
}
function Stat({icon:Icon,label,value}){return <div className="stat"><div><Icon size={20}/></div><span>{label}</span><b>{value}</b></div>;}

function PassengerTrips({notify}) {
  const [from,setFrom]=useState(""),[to,setTo]=useState(""),[date,setDate]=useState(""),[page,setPage]=useState(1),[result,setResult]=useState({items:[],total:0,pages:1}),[busy,setBusy]=useState(false);
  const search=async(p=1)=>{setBusy(true);try{const q=new URLSearchParams({from,to,date,page:p,limit:5});const r=await api(`/trips?${q}`);setResult(r);setPage(p);}catch(e){notify(e.message,"error");}finally{setBusy(false);}};
  useEffect(()=>{search(1);},[]);
  return <div className="stack"><PageIntro title="Find your next trip" subtitle="Search by origin, destination and travel date." icon={Search}/>
    <section className="panel"><div className="panel-head"><h2>Search buses</h2></div><form className="search-form" onSubmit={e=>{e.preventDefault();search(1);}}><label>FROM<input value={from} onChange={e=>setFrom(e.target.value)} placeholder="Leaving from"/></label><label>TO<input value={to} onChange={e=>setTo(e.target.value)} placeholder="Going to"/></label><label>TRAVEL DATE<input type="date" min={dateInput(new Date())} value={date} onChange={e=>setDate(e.target.value)}/></label><button className="btn primary" disabled={busy}><Search size={16}/> Search</button></form></section>
    <div className="panel-head result-head"><div><h2>Available trips</h2><p>{result.total} trip(s) found · Future trips only · 5 per page</p></div><button className="btn outline small" onClick={()=>search(1)}><RefreshCw size={14}/> Refresh</button></div>
    {busy?<div className="empty">Searching…</div>:result.items.length===0?<div className="empty panel">No trips found. Try another route or date.</div>:<div className="trip-cards">{result.items.map(t=><TripCard key={t.id} trip={t}/>)}</div>}
    {result.pages>1&&<div className="pagination"><button disabled={page<=1} onClick={()=>search(page-1)}><ChevronLeft size={16}/> Previous</button><span>Page <b>{page}</b> of {result.pages}</span><button disabled={page>=result.pages} onClick={()=>search(page+1)}>Next <ChevronRight size={16}/></button></div>}
  </div>;
}
function PageIntro({title,subtitle,icon:Icon}){return <div className="page-intro"><div><h1>{title}</h1><p>{subtitle}</p></div><div className="intro-icon"><Icon/></div></div>;}
function TripCard({trip}) {
  const navigate=useNavigate();
  return <article className="trip-card"><div className="trip-company"><div className="bus-square"><Bus/></div><div><b>{trip.from_city} → {trip.to_city}</b><small>Route #{trip.route_id}</small></div></div><div className="trip-mid"><div><b>{new Date(trip.departure_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</b><small>{trip.from_city}</small></div><span className="dotted-route">────────</span><div><b>{dateText(trip.departure_at)}</b><small>{trip.to_city}</small></div></div><div className="trip-price"><b>{money(trip.price)}</b><small>{trip.seats_left} seats left</small></div><button className="btn primary" disabled={trip.seats_left<=0} onClick={()=>navigate(`/trips/${trip.id}/seats`)}>Select seats <ChevronRight size={16}/></button></article>;
}

function SeatBooking({user,notify}) {
  const {id}=useLocationParams();
  const [trip,setTrip]=useState(null),[selected,setSelected]=useState([]),[busy,setBusy]=useState(false);
  useEffect(()=>{api(`/trips/${id}`).then(r=>setTrip(r.trip)).catch(e=>notify(e.message,"error"));},[id]);
  const toggle=n=>setSelected(prev=>prev.includes(n)?prev.filter(x=>x!==n):prev.length>=4?(notify("Maximum 4 seats per passenger per trip.","error"),prev):[...prev,n]);
  const book=async()=>{setBusy(true);try{const result=await api("/bookings",{method:"POST",body:JSON.stringify({trip_id:Number(id),seat_numbers:selected})});notify(`Booking confirmed. Reference: ${result.booking_ref}`);setSelected([]);const r=await api(`/trips/${id}`);setTrip(r.trip);}catch(e){notify(e.message,"error");}finally{setBusy(false);}};
  if(!trip)return <div className="empty panel">Loading trip…</div>;
  return <div className="stack"><PageIntro title="Choose your seats" subtitle={`${trip.from_city} to ${trip.to_city} · ${dateText(trip.departure_at)}`} icon={Armchair}/>
    <div className="booking-layout"><section className="panel"><div className="panel-head"><div><h2>Seat layout</h2><p>Choose up to four seats</p></div><b className="selection-count">{selected.length}/4 selected</b></div><div className="seat-legend"><span><i className="free"/>Available</span><span><i className="chosen"/>Selected</span><span><i className="taken"/>Booked</span></div><div className="driver"><span>DRIVER</span><Bus/></div><div className="seat-grid">{Array.from({length:trip.total_seats},(_,i)=>i+1).map(n=><button key={n} disabled={trip.booked_seats.includes(n)} className={`seat ${trip.booked_seats.includes(n)?"taken":selected.includes(n)?"chosen":""}`} onClick={()=>toggle(n)}><Armchair size={17}/><small>{n}</small></button>)}</div></section>
      <section className="panel summary"><h2>Booking summary</h2><div className="summary-route"><b>{trip.from_city}</b><span>→</span><b>{trip.to_city}</b></div><div className="summary-line"><span>Departure</span><b>{new Date(trip.departure_at).toLocaleString()}</b></div><div className="summary-line"><span>Seats</span><b>{selected.join(", ")||"—"}</b></div><div className="summary-line"><span>Price per seat</span><b>{money(trip.price)}</b></div><div className="summary-total"><span>Total</span><b>{money(selected.length*trip.price)}</b></div><button className="btn primary full" disabled={!selected.length||busy} onClick={book}>{busy?"Booking…":"Confirm booking"}</button></section></div>
  </div>;
}
function useLocationParams(){const location=useLocation();return {id:location.pathname.split("/")[2]};}

function MyBookings({notify}) {
  const [bookings,setBookings]=useState([]),[filter,setFilter]=useState("all"),[busy,setBusy]=useState(true);
  const load=()=>api("/bookings/mine").then(r=>setBookings(r.bookings)).catch(e=>notify(e.message,"error")).finally(()=>setBusy(false));
  useEffect(()=>{load();},[]);
  const cancel=async ref=>{if(!window.confirm("Cancel this booking? The refund will be calculated from departure time."))return;try{const r=await api(`/bookings/${ref}/cancel`,{method:"POST"});notify(`Cancelled. Refund: ${money(r.refund_amount)} (${r.refund_percent}%).`);load();}catch(e){notify(e.message,"error");}};
  const rows=bookings.filter(b=>filter==="all"||b.status===filter);
  return <div className="stack"><PageIntro title="My bookings" subtitle="View your tickets and manage cancellations." icon={Ticket}/><div className="tabs">{["all","booked","cancelled"].map(x=><button className={filter===x?"active":""} onClick={()=>setFilter(x)} key={x}>{x==="booked"?"Active":x[0].toUpperCase()+x.slice(1)}</button>)}</div>
    {busy?<div className="empty panel">Loading bookings…</div>:rows.length===0?<div className="empty panel">No bookings found in this category.</div>:<div className="booking-list">{rows.map(b=><article className="panel booking-card" key={b.booking_ref}><div className="booking-head"><div><b>Booking {b.booking_ref}</b><small>Booked {new Date(b.booked_at).toLocaleString()}</small></div><span className={`status ${b.status}`}>{b.status}</span></div><div className="booking-route"><div><small>FROM</small><b>{b.from_city}</b></div><span>→</span><div><small>TO</small><b>{b.to_city}</b></div></div><div className="booking-meta"><span><CalendarDays size={15}/>{dateText(b.departure_at)}</span><span><Clock3 size={15}/>{new Date(b.departure_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span><span><Armchair size={15}/>Seat {b.seat_no}</span></div><div className="booking-bottom"><div><small>{b.status==="cancelled"?"Refund":"Ticket price"}</small><b>{money(b.status==="cancelled"?b.refund_amount:b.price)}</b></div>{b.status==="booked"&&<button className="btn danger-outline" onClick={()=>cancel(b.booking_ref)}>Cancel booking</button>}</div></article>)}</div>}
  </div>;
}

function AdminTrips({notify}) {
  const [trips,setTrips]=useState([]),[routes,setRoutes]=useState([]),[modal,setModal]=useState(false),[editing,setEditing]=useState(null);
  const blank={route_id:"",departure_at:tomorrow()+"T09:00",price:"",total_seats:40};
  const [form,setForm]=useState(blank);
  const load=()=>Promise.all([api("/trips?limit=100&include_past=true"),api("/routes")]).then(([t,r])=>{setTrips(t.items);setRoutes(r.routes);}).catch(e=>notify(e.message,"error"));
  useEffect(()=>{load();},[]);
  const save=async e=>{e.preventDefault();const body={...form,route_id:Number(form.route_id),price:Number(form.price),total_seats:Number(form.total_seats),departure_at:new Date(form.departure_at).toISOString()};try{await api(editing?`/trips/${editing}`:"/trips",{method:editing?"PUT":"POST",body:JSON.stringify(body)});notify(editing?"Trip updated.":"Trip created.");setModal(false);load();}catch(e){notify(e.message,"error");}};
  const edit=t=>{setEditing(t.id);setForm({route_id:String(t.route_id),departure_at:new Date(t.departure_at).toISOString().slice(0,16),price:t.price,total_seats:t.total_seats});setModal(true);};
  const remove=async id=>{if(!window.confirm("Delete this trip?"))return;try{await api(`/trips/${id}`,{method:"DELETE"});notify("Trip deleted.");load();}catch(e){notify(e.message,"error");}};
  return <div className="stack"><div className="page-intro"><div><h1>Trip management</h1><p>Create, update and delete scheduled trips.</p></div><button className="btn primary" onClick={()=>{setEditing(null);setForm({...blank,route_id:String(routes[0]?.id||"")});setModal(true);}}><Plus size={16}/> Add trip</button></div>
    <section className="panel"><div className="panel-head"><div><h2>Scheduled trips</h2><p>{trips.length} trip(s)</p></div><button className="btn outline small" onClick={load}><RefreshCw size={14}/> Refresh</button></div><div className="table-scroll"><table><thead><tr><th>ROUTE</th><th>DEPARTURE</th><th>PRICE</th><th>SEATS</th><th>ACTIVE BOOKED</th><th>ACTIONS</th></tr></thead><tbody>{trips.map(t=><tr key={t.id}><td><b>{t.from_city} → {t.to_city}</b><small>Route #{t.route_id}</small></td><td>{new Date(t.departure_at).toLocaleString()}</td><td>{money(t.price)}</td><td>{t.seats_left}/{t.total_seats} left</td><td>{t.active_bookings}</td><td><div className="actions"><button className="icon-btn" onClick={()=>edit(t)} title="Edit"><Pencil size={15}/></button><button className="icon-btn red" onClick={()=>remove(t.id)} title="Delete"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div></section>
    {modal&&<Modal title={editing?"Edit trip":"Create trip"} close={()=>setModal(false)}><form className="form-stack" onSubmit={save}><label>Route<select required value={form.route_id} onChange={e=>setForm({...form,route_id:e.target.value})}><option value="">Select route</option>{routes.map(r=><option key={r.id} value={r.id}>{r.from_city} → {r.to_city}</option>)}</select></label><label>Departure date and time<input type="datetime-local" required value={form.departure_at} onChange={e=>setForm({...form,departure_at:e.target.value})}/></label><label>Price (must be greater than 0)<input type="number" min="0.01" step="0.01" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>Total seats (1–40)<input type="number" min="1" max="40" required value={form.total_seats} onChange={e=>setForm({...form,total_seats:e.target.value})}/></label><div className="modal-actions"><button type="button" className="btn outline" onClick={()=>setModal(false)}>Cancel</button><button className="btn primary">{editing?"Save changes":"Create trip"}</button></div></form></Modal>}
  </div>;
}

function AdminRoutes({notify}) {
  const [routes,setRoutes]=useState([]),[modal,setModal]=useState(false),[editing,setEditing]=useState(null),[from,setFrom]=useState(""),[to,setTo]=useState("");
  const load=()=>api("/routes").then(r=>setRoutes(r.routes)).catch(e=>notify(e.message,"error"));
  useEffect(()=>{load();},[]);
  const open=r=>{setEditing(r?.id||null);setFrom(r?.from_city||"");setTo(r?.to_city||"");setModal(true);};
  const save=async e=>{e.preventDefault();try{await api(editing?`/routes/${editing}`:"/routes",{method:editing?"PUT":"POST",body:JSON.stringify({from_city:from,to_city:to})});notify("Route saved.");setModal(false);load();}catch(e){notify(e.message,"error");}};
  const remove=async id=>{if(!window.confirm("Delete this route? A route used by trips cannot be deleted."))return;try{await api(`/routes/${id}`,{method:"DELETE"});notify("Route deleted.");load();}catch(e){notify(e.message,"error");}};
  return <div className="stack"><div className="page-intro"><div><h1>Route management</h1><p>Manage origin and destination pairs used by trips.</p></div><button className="btn primary" onClick={()=>open(null)}><Plus size={16}/> Add route</button></div><section className="panel"><div className="table-scroll"><table><thead><tr><th>ROUTE ID</th><th>FROM CITY</th><th>TO CITY</th><th>ACTIONS</th></tr></thead><tbody>{routes.map(r=><tr key={r.id}><td>#{r.id}</td><td><b>{r.from_city}</b></td><td><b>{r.to_city}</b></td><td><div className="actions"><button className="icon-btn" onClick={()=>open(r)}><Pencil size={15}/></button><button className="icon-btn red" onClick={()=>remove(r.id)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div></section>
    {modal&&<Modal title={editing?"Edit route":"Create route"} close={()=>setModal(false)}><form className="form-stack" onSubmit={save}><label>From city<input required value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To city<input required value={to} onChange={e=>setTo(e.target.value)}/></label><div className="modal-actions"><button type="button" className="btn outline" onClick={()=>setModal(false)}>Cancel</button><button className="btn primary">Save route</button></div></form></Modal>}
  </div>;
}

function AdminUsers() {
  const [users,setUsers]=useState([]),[error,setError]=useState("");
  useEffect(()=>{api("/admin/users").then(r=>setUsers(r.users)).catch(e=>setError(e.message));},[]);
  return <div className="stack"><PageIntro title="Passenger directory" subtitle="Registered accounts and their roles." icon={Users}/><section className="panel"><div className="table-scroll"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>JOINED</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td><td><span className={`status ${u.role==="admin"?"admin-status":"booked"}`}>{u.role}</span></td><td>{dateText(u.created_at)}</td></tr>)}</tbody></table></div>{error&&<p className="error-text">{error}</p>}</section></div>;
}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close}><X/></button></div>{children}</div></div>;}
function Forbidden(){return <div className="empty panel"><ShieldCheck size={35}/><h3>403 · Access denied</h3><p>Your account does not have permission to access this admin section.</p></div>;}
export default App;

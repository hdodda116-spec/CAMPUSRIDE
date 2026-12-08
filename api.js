import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, Bell, BusFront, CalendarDays, Check, ChevronDown, CircleHelp, Clock3,
  CloudRain, Compass, CreditCard, GraduationCap, Home, LogIn, LogOut, MapPin,
  Menu, Navigation, Route as RouteIcon, Search, Settings, ShieldCheck, Sparkles,
  Ticket, UserRound, Users, Wallet, X, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from './api';
import { MagicCard } from './components/ui/magic-card';
import { ShimmerButton } from './components/ui/shimmer-button';
import { Spotlight } from './components/ui/spotlight';
import { SplitText } from './components/ui/split-text';
import './styles.css';

const ROUTES = [
  { busNumber: 1, tag: 'AU-BUS-01', name: 'Route 01', area: 'Chaderghat', stops: ['Chaderghat','Malakpet Yashoda Hospital','Dilsukhnagar','Chaitanyapuri','L.B. Nagar','Nagole','Uppal','University'], timings: ['8:00 AM','8:05 AM','8:15 AM','8:20 AM','8:30 AM','8:40 AM','8:50 AM','9:10 AM'] },
  { busNumber: 2, tag: 'AU-BUS-02', name: 'Route 02', area: 'Himayathnagar', stops: ['Himayathnagar','Narayanaguda','Barkathpura','Koranti','Vidhyanagar','Shivam Road',"6 No 'X' Road",'Amberpet','Ramanthapur','Uppal','University'], timings: ['8:00 AM','8:05 AM','8:10 AM','8:15 AM','8:20 AM','8:25 AM','8:30 AM','8:35 AM','8:40 AM','8:50 AM','9:10 AM'] },
  { busNumber: 3, tag: 'AU-BUS-03', name: 'Route 03', area: 'Malkajgiri', stops: ['Mettuguda','Malkajigiri X Road','Anutex','Safilguda','Neredmet X Road','ECIL','Moulali','Housing Board','Mallapur','Hemanagar','Chilakanagar','Boduppal','Medipally','University'], timings: ['7:40 AM','7:55 AM','8:00 AM','8:05 AM','8:15 AM','8:25 AM','8:30 AM','8:35 AM','8:40 AM','8:45 AM','8:50 AM','8:55 AM','9:00 AM','9:05 AM'] },
  { busNumber: 4, tag: 'AU-BUS-04', name: 'Route 04', area: 'Ameerpet', stops: ['Ameerpet','Panjagutta','CM Camp Office','Begumpet','Paradise','Sangeeth','Secunderabad Railway Station',"Chilkaguda 'X' Road",'Mettugudu','Tarnaka','Habsiguda','Uppal','Peerzadiguda Khaman','University'], timings: ['7:25 AM','7:30 AM','7:35 AM','7:40 AM','7:50 AM','8:00 AM','8:05 AM','8:10 AM','8:15 AM','8:25 AM','8:30 AM','8:35 AM','8:50 AM','9:00 AM'] }
];

const NAV = [
  ['home','Home',Home], ['ride','My ride',BusFront], ['routes','Routes',RouteIcon],
  ['boarding','Boarding',Users], ['travel','Travel & fees',CreditCard], ['updates','Updates',Bell],
  ['profile','Profile',UserRound], ['settings','Settings',Settings]
];

function getSession() {
  try { return JSON.parse(localStorage.getItem('campusride_session') || 'null'); } catch { return null; }
}
function saveSession(student) { localStorage.setItem('campusride_session', JSON.stringify(student)); }
function clearSession() { localStorage.removeItem('campusride_session'); }

function Logo({ compact = false }) {
  return <div className="brand"><span className="brand-mark"><BusFront size={18}/></span>{!compact && <span>CAMPUS<span>RIDE</span></span>}</div>;
}

function App() {
  const [session, setSession] = useState(getSession());
  const [page, setPage] = useState(session ? 'home' : 'landing');
  const [routes, setRoutes] = useState(ROUTES);
  const [buses, setBuses] = useState([]);
  const [fees, setFees] = useState(null);
  const [queue, setQueue] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [modes, setModes] = useState([]);
  const [online, setOnline] = useState(false);
  const [selectedBus, setSelectedBus] = useState(Number(localStorage.getItem('campusride_bus') || 1));
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__campusrideToast);
    window.__campusrideToast = window.setTimeout(() => setToast(null), 3200);
  };

  const refresh = async () => {
    try {
      const [routeData, busData] = await Promise.all([api.routes(), api.buses()]);
      setRoutes((routeData?.length ? routeData : ROUTES).map(r => ({ ...r, area: r.area || r.from || r.name?.replace(/^Route \d+ - /, '') || 'Campus' })));
      setBuses(busData || []);
      setOnline(true);
      if (session?.id) {
        const [q, f, n, m] = await Promise.all([
          api.queue(session.id, selectedBus), api.fees(session.id), api.notifications(), api.modes()
        ]);
        setQueue(q); setFees(f); setUpdates(n || []); setModes(m || []);
      }
    } catch { setOnline(false); }
  };

  useEffect(() => { refresh(); }, [session?.id, selectedBus]);
  useEffect(() => {
    const id = window.setInterval(refresh, 8000);
    return () => window.clearInterval(id);
  }, [session?.id, selectedBus]);

  const login = async (credentials) => {
    const student = await api.login(credentials);
    saveSession(student); setSession(student); setPage('home'); notify('Welcome back. Your ride is ready.');
  };
  const register = async (data) => {
    const result = await api.register(data);
    const student = result.student || { ...data, id: data.id, name: data.name, email: data.email, route: data.route, boardingLocation: data.boardingLocation, travelDays: 0 };
    saveSession(student); setSession(student); setPage('home'); notify('Account created successfully.');
  };
  const logout = () => { clearSession(); setSession(null); setPage('landing'); notify('You have been signed out.'); };

  const selectBus = (bus) => {
    setSelectedBus(Number(bus));
    localStorage.setItem('campusride_bus', String(bus));
    setPage('ride');
  };

  const joinQueue = async () => {
    if (!session) return setPage('login');
    try {
      const data = await api.joinQueue({ studentId: session.id, name: session.name, bus: selectedBus });
      setQueue(data); notify(`You're in the queue at position #${data.position}.`); await refresh();
    } catch (e) { notify(e.message, 'error'); }
  };
  const leaveQueue = async () => {
    try { await api.leaveQueue({ studentId: session.id, bus: selectedBus }); notify('You left the boarding queue.'); await refresh(); }
    catch (e) { notify(e.message, 'error'); }
  };
  const board = async () => {
    try {
      const data = await api.board({ studentId: session.id, bus: selectedBus });
      if (data.studentId === session.id) {
        await api.markTravel({ studentId: session.id });
        notify('Boarded. Have a safe trip!');
      } else notify(`FIFO boarding is moving first with ${data.studentId}.`, 'info');
      await refresh();
    } catch (e) { notify(e.message, 'error'); }
  };
  const leaveBus = async () => {
    try { await api.leaveBus({ studentId: session.id, bus: selectedBus }); notify('Ride marked complete.'); await refresh(); }
    catch (e) { notify(e.message, 'error'); }
  };

  useEffect(() => {
    if (!session && ['home','ride','routes','boarding','travel','updates','profile','settings'].includes(page)) setPage('landing');
  }, [session, page]);

  if (page === 'landing') return <Landing online={online} onLogin={() => setPage('login')} onRegister={() => setPage('register')} onRoutes={() => setPage('public-routes')} />;
  if (page === 'public-routes') return <PublicRoutes routes={routes} onBack={() => setPage('landing')} onLogin={() => setPage('login')} />;
  if (page === 'login') return <Auth mode="login" onSubmit={login} onSwitch={() => setPage('register')} onBack={() => setPage('landing')} />;
  if (page === 'register') return <Auth mode="register" onSubmit={register} onSwitch={() => setPage('login')} onBack={() => setPage('landing')} routes={routes} />;

  return <Portal
    page={page} setPage={setPage} session={session} online={online} routes={routes} buses={buses} fees={fees}
    queue={queue} updates={updates} modes={modes} selectedBus={selectedBus} selectBus={selectBus}
    onJoinQueue={joinQueue} onLeaveQueue={leaveQueue} onBoard={board} onLeaveBus={leaveBus} onLogout={logout} notify={notify}
  />;
}

function Landing({ online, onLogin, onRegister, onRoutes }) {
  return <div className="site-shell">
    <header className="marketing-nav"><Logo/><div className="desktop-nav"><button onClick={onRoutes}>Routes</button><button>How it works</button><button>Support</button></div><div className="nav-actions"><span className={`status-pill ${online ? 'online' : ''}`}><i/>{online ? 'Live service' : 'Service check'}</span><button className="ghost-btn" onClick={onLogin}>Sign in</button><ShimmerButton onClick={onRegister}>Get started <ArrowRight size={16}/></ShimmerButton></div></header>
    <main>
      <Spotlight className="hero-wrap"><section className="hero">
        <div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> Student transport, simplified</div><h1><SplitText text="Your campus ride, without the guesswork."/></h1><p>See your route, track boarding, manage travel days and understand your transport fees from one calm student dashboard.</p><div className="hero-actions"><ShimmerButton onClick={onRegister}>Start your ride <ArrowRight size={16}/></ShimmerButton><button className="text-btn" onClick={onRoutes}>Explore routes <Compass size={16}/></button></div><div className="hero-trust"><span><ShieldCheck size={15}/> Secure student access</span><span><Zap size={15}/> Live bus status</span><span><Ticket size={15}/> Simple fee view</span></div></div>
        <div className="hero-visual"><div className="floating-badge badge-top"><span className="live-dot"/> Route network online</div><div className="phone-card"><div className="phone-top"><span>8:30 AM</span><span>Today</span></div><div className="mini-route"><div className="mini-stop active"><span/><div><b>Chaderghat</b><small>Pickup · 8:00 AM</small></div></div><div className="mini-line"/><div className="mini-stop"><span/><div><b>L.B. Nagar</b><small>Current route</small></div></div><div className="mini-line"/><div className="mini-stop end"><span/><div><b>University</b><small>Arrival · 9:10 AM</small></div></div></div><div className="ride-card-footer"><div><small>Available seats</small><b>11 <em>/ 40</em></b></div><span className="seat-ring">72%</span></div></div><div className="floating-badge badge-bottom"><Clock3 size={14}/> Next pickup in <b>12 min</b></div></div>
      </section></Spotlight>
      <section className="section-width proof-row"><div><b>4</b><span>campus routes</span></div><div><b>40</b><span>seats per bus</span></div><div><b>FIFO</b><span>fair boarding</span></div><div><b>1</b><span>student dashboard</span></div></section>
      <section className="section-width feature-section"><div className="section-heading"><span className="eyebrow">BUILT FOR THE RIDE</span><h2>Everything you need before you leave home.</h2><p>Clean information hierarchy, focused actions and responsive layouts designed around a student's actual trip.</p></div><div className="feature-grid"><MagicCard><FeatureIcon icon={<Navigation/>}/><h3>Know your route</h3><p>Browse every stop with connected timelines and exact pickup times.</p><span className="feature-link">View routes <ArrowRight size={14}/></span></MagicCard><MagicCard><FeatureIcon icon={<Users/>}/><h3>Board fairly</h3><p>Join a real FIFO queue and see your position before heading to the bus.</p><span className="feature-link">See boarding <ArrowRight size={14}/></span></MagicCard><MagicCard><FeatureIcon icon={<Wallet/>}/><h3>Understand your fees</h3><p>See boarding location, daily rate and travel-day total without hunting through menus.</p><span className="feature-link">View fees <ArrowRight size={14}/></span></MagicCard></div></section>
      <section className="section-width quote-band"><div><span className="eyebrow">ONE SIMPLE IDEA</span><h2>Less waiting. Less uncertainty. More campus time.</h2></div><div className="quote-stats"><span><Check size={16}/> Live route data</span><span><Check size={16}/> Responsive on mobile</span><span><Check size={16}/> Clear boarding state</span></div></section>
    </main><footer className="site-footer"><Logo/><span>Student transport made easier.</span><small>© 2026 CAMPUSRIDE</small></footer>
  </div>;
}

function FeatureIcon({ icon }) { return <div className="feature-icon">{icon}</div>; }

function Auth({ mode, onSubmit, onSwitch, onBack, routes = ROUTES }) {
  const isLogin = mode === 'login';
  const [form, setForm] = useState(isLogin ? { studentId:'', password:'' } : { id:'', name:'', email:'', password:'', route:routes[0]?.name || 'Route 01 - Chaderghat', boardingLocation:routes[0]?.stops?.[0] || 'Chaderghat' });
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const routeStops = routes.find(r => r.name === form.route)?.stops || ROUTES[0].stops;
  const submit = async e => { e.preventDefault(); setLoading(true); setError(''); try { await onSubmit(form); } catch(e) { setError(e.message); } finally { setLoading(false); } };
  return <div className="auth-shell"><div className="auth-art"><button className="back-btn" onClick={onBack}><ArrowRight size={15} style={{transform:'rotate(180deg)'}}/> Back</button><Logo/><div><span className="eyebrow">CAMPUSRIDE</span><h1>{isLogin ? 'Welcome back.' : 'Your ride starts here.'}</h1><p>{isLogin ? 'Sign in to see your route, queue position, travel days and transport fees.' : 'Create your student account and connect it to your preferred campus route.'}</p></div><div className="art-route"><span>Route network</span><b>04</b><small>routes · 40 seats each</small></div></div><div className="auth-panel"><div className="auth-card"><div className="mobile-brand"><Logo/></div><span className="eyebrow">{isLogin ? 'STUDENT ACCESS' : 'NEW STUDENT'}</span><h2>{isLogin ? 'Sign in to CAMPUSRIDE' : 'Create your account'}</h2><p className="auth-sub">{isLogin ? 'Use your Student ID or registered Gmail.' : 'Use your university identity and choose your pickup point.'}</p><form onSubmit={submit}>{isLogin ? <><Field label="Student ID or Gmail" value={form.studentId} onChange={v=>setForm({...form,studentId:v})} placeholder="251UIR2020 or you@gmail.com"/><Field label="Password" type="password" value={form.password} onChange={v=>setForm({...form,password:v})} placeholder="Your password"/></> : <><div className="field-grid"><Field label="Student ID" value={form.id} onChange={v=>setForm({...form,id:v})} placeholder="251UIR2020"/><Field label="Full name" value={form.name} onChange={v=>setForm({...form,name:v})} placeholder="Your name"/></div><Field label="Gmail address" type="email" value={form.email} onChange={v=>setForm({...form,email:v})} placeholder="you@gmail.com"/><Field label="Password" type="password" value={form.password} onChange={v=>setForm({...form,password:v})} placeholder="Create a password"/><div className="field-grid"><SelectField label="Route" value={form.route} onChange={v=>setForm({...form,route:v,boardingLocation:routes.find(r=>r.name===v)?.stops[0] || ''})} options={routes.map(r=>r.name)}/><SelectField label="Pickup" value={form.boardingLocation} onChange={v=>setForm({...form,boardingLocation:v})} options={routeStops}/></div></>}{error && <div className="form-error"><X size={15}/>{error}</div>}<button className="form-submit" disabled={loading}>{loading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}<ArrowRight size={17}/></button></form><p className="auth-switch">{isLogin ? 'New to CAMPUSRIDE?' : 'Already have an account?'} <button onClick={onSwitch}>{isLogin ? 'Create account' : 'Sign in'}</button></p></div></div></div>;
}
function Field({ label, value, onChange, placeholder, type='text' }) { return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required/></label>; }
function SelectField({ label, value, onChange, options }) { return <label className="field"><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select><ChevronDown size={14}/></label>; }

function PublicRoutes({ routes, onBack, onLogin }) {
  return <div className="simple-page"><header className="marketing-nav"><Logo/><button className="ghost-btn" onClick={onLogin}>Sign in</button></header><main className="routes-public"><button className="back-link" onClick={onBack}><ArrowRight size={14} style={{transform:'rotate(180deg)'}}/> Back</button><div className="section-heading"><span className="eyebrow">ROUTE NETWORK</span><h1>Find the stop that works for you.</h1><p>Every CAMPUSRIDE route, connected as a clear pickup timeline.</p></div><div className="public-route-grid">{routes.map(r=><RouteCard key={r.busNumber} route={r} publicView/>)}</div></main></div>;
}

function Portal({ page, setPage, session, online, routes, buses, fees, queue, updates, modes, selectedBus, selectBus, onJoinQueue, onLeaveQueue, onBoard, onLeaveBus, onLogout, notify }) {
  const currentRoute = routes.find(r => Number(r.busNumber) === selectedBus) || ROUTES[selectedBus - 1];
  const currentBus = buses.find(b => Number(b.busNumber) === selectedBus) || { busNumber:selectedBus, capacity:40, occupied:0, available:40, queue:0 };
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = NAV.find(n=>n[0]===page)?.[1] || 'Home';
  return <div className="portal"><aside className={mobileOpen ? 'open' : ''}><div className="side-top"><Logo/><button className="close-mobile" onClick={()=>setMobileOpen(false)}><X/></button></div><div className="side-label">STUDENT</div><div className="side-nav">{NAV.map(([id,label,Icon])=><button key={id} className={page===id?'active':''} onClick={()=>{setPage(id);setMobileOpen(false)}}><Icon size={17}/><span>{label}</span></button>)}</div><div className="side-bottom"><div className={`service-state ${online?'online':''}`}><i/>{online?'Service connected':'Waiting for service'}</div><button className="logout-btn" onClick={onLogout}><LogOut size={16}/> Sign out</button></div></aside><div className="portal-main"><header className="portal-header"><button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div><span className="eyebrow">STUDENT PORTAL</span><h1>{title}</h1></div><div className="header-right"><button className="icon-btn" onClick={()=>setPage('updates')}><Bell size={18}/>{updates.length>0&&<i/>}</button><div className="avatar">{session.name?.slice(0,1).toUpperCase() || 'S'}</div></div></header><AnimatePresence mode="wait"><motion.main key={page} className="portal-content" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:.22}}>{page==='home'&&<HomePage session={session} currentRoute={currentRoute} currentBus={currentBus} queue={queue} fees={fees} selectBus={selectBus} setPage={setPage} modes={modes}/>} {page==='ride'&&<RidePage route={currentRoute} bus={currentBus} selectBus={selectBus} buses={buses} queue={queue} onLeaveBus={onLeaveBus} setPage={setPage}/>} {page==='routes'&&<RoutesPage routes={routes} buses={buses} selectedBus={selectedBus} selectBus={selectBus}/>} {page==='boarding'&&<BoardingPage route={currentRoute} bus={currentBus} queue={queue} onJoinQueue={onJoinQueue} onLeaveQueue={onLeaveQueue} onBoard={onBoard}/>} {page==='travel'&&<TravelPage fees={fees} currentRoute={currentRoute} session={session}/>} {page==='updates'&&<UpdatesPage updates={updates} modes={modes}/>} {page==='profile'&&<ProfilePage session={session} route={currentRoute}/>} {page==='settings'&&<SettingsPage notify={notify}/>}</motion.main></AnimatePresence></div></div>;
}

function HomePage({ session, currentRoute, currentBus, queue, fees, selectBus, setPage, modes }) {
  const seats = currentBus.capacity ? Math.round((currentBus.available / currentBus.capacity) * 100) : 0;
  return <><div className="welcome-card"><div><span className="eyebrow">GOOD TO SEE YOU</span><h2>Hi, {session.name?.split(' ')[0] || 'student'}.</h2><p>Your next ride is lined up. Here’s the snapshot.</p></div><div className="welcome-route"><span>YOUR ROUTE</span><b>{currentRoute.name}</b><small>{currentRoute.area} → University</small></div></div><div className="dashboard-grid"><MagicCard className="route-focus"><div className="card-top"><div><span className="eyebrow">NEXT RIDE</span><h3>{currentRoute.area}</h3></div><button className="small-link" onClick={()=>setPage('ride')}>Open ride <ArrowRight size={14}/></button></div><div className="route-line-home"><span className="route-node active"/><div><b>{currentRoute.stops[0]}</b><small>{currentRoute.timings[0]}</small></div><div className="route-dash"/><span className="route-node end"/><div><b>University</b><small>{currentRoute.timings.at(-1)}</small></div></div><div className="route-meta"><span><BusFront size={15}/> {currentBus.available} seats available</span><span><Clock3 size={15}/> {currentRoute.timings[0]} departure</span></div></MagicCard><MagicCard><div className="card-top"><div><span className="eyebrow">BOARDING</span><h3>{queue?.position ? `Position #${queue.position}` : 'Not in queue'}</h3></div><span className="status-tag">{queue?.position ? 'Waiting' : 'Ready'}</span></div><p className="card-copy">{queue?.position ? `There ${queue.position === 1 ? 'is' : 'are'} ${queue.waiting} student${queue.waiting===1?'':'s'} ahead in this bus queue.` : 'Join when you are ready. Your place is assigned fairly.'}</p><button className="wide-soft-btn" onClick={()=>setPage('boarding')}>{queue?.position ? 'Manage boarding' : 'Join boarding queue'} <ArrowRight size={15}/></button></MagicCard><MagicCard><div className="card-top"><div><span className="eyebrow">TRAVEL & FEES</span><h3>₹{fees?.total ?? 0}</h3></div><Wallet size={18}/></div><p className="card-copy">{fees?.travelDays ?? 0} travel day{fees?.travelDays===1?'':'s'} · ₹{fees?.dailyRate ?? 0}/day from {fees?.boardingLocation || session.boardingLocation || 'your stop'}.</p><button className="wide-soft-btn" onClick={()=>setPage('travel')}>Open details <ArrowRight size={15}/></button></MagicCard><div className="quick-panel"><div><span className="eyebrow">SERVICE</span><h3>{modes.length ? 'Campus update active' : 'All clear for today'}</h3><p>{modes.length ? modes.join(' · ') : 'No special transport mode is active right now.'}</p></div><div className="quick-actions"><button onClick={()=>setPage('routes')}><Search size={16}/> Browse routes</button><button onClick={()=>setPage('updates')}><Bell size={16}/> Updates</button></div></div></div></>;
}

function RidePage({ route, bus, selectBus, buses, queue, onLeaveBus, setPage }) {
  return <div><PageIntro eyebrow="MY RIDE" title={`${route.area} to University`} text="Your selected route, live capacity and stop-by-stop pickup plan." action={<BusSwitcher buses={buses} selected={route.busNumber} onChange={selectBus}/>}/><div className="ride-overview"><MagicCard className="ride-status-card"><div className="ride-status-head"><div><span className="eyebrow">BUS {String(bus.busNumber).padStart(2,'0')}</span><h2>{route.name}</h2><p>{route.area} → University</p></div><span className="live-tag"><i/> Live</span></div><div className="capacity-meter"><div><span>Seats available</span><b>{bus.available}<small> / {bus.capacity}</small></b></div><div className="meter"><span style={{width:`${Math.max(0,Math.min(100,(bus.occupied/bus.capacity)*100))}%`}}/></div><small>{bus.occupied} occupied · {bus.queue ?? 0} waiting in boarding queue</small></div>{queue?.position===1 && <button className="wide-dark-btn" onClick={()=>setPage('boarding')}>You're first in line <ArrowRight size={15}/></button>}</MagicCard><div className="ride-stats"><Stat icon={<Clock3/>} label="Departure" value={route.timings[0]}/><Stat icon={<MapPin/>} label="Pickup" value={route.stops[0]}/><Stat icon={<Ticket/>} label="Stops" value={String(route.stops.length)}/></div></div><section className="timeline-section"><div className="section-heading compact"><span className="eyebrow">STOP TIMELINE</span><h2>Your journey, at a glance.</h2></div><RouteTimeline route={route}/></section>{bus.occupied>0 && <button className="outline-action" onClick={onLeaveBus}>Leave bus / finish ride</button>}</div>;
}
function Stat({icon,label,value}) { return <MagicCard className="stat-card"><span className="stat-icon">{icon}</span><small>{label}</small><b>{value}</b></MagicCard>; }
function RoutesPage({ routes, buses, selectedBus, selectBus }) { return <div><PageIntro eyebrow="ROUTES" title="Choose your route." text="Compare all four campus routes without losing the pickup details."/><div className="route-grid">{routes.map(route=><RouteCard key={route.busNumber} route={route} bus={buses.find(b=>Number(b.busNumber)===Number(route.busNumber))} selected={selectedBus===Number(route.busNumber)} onSelect={()=>selectBus(route.busNumber)}/>)}</div></div>; }
function RouteCard({ route, bus, selected, onSelect, publicView=false }) { return <MagicCard className={`route-card ${selected?'selected':''}`} onClick={onSelect}><div className="route-card-top"><div><span className="route-number">0{route.busNumber}</span><div><b>{route.name}</b><small>{route.area} → University</small></div></div>{selected && <span className="selected-chip"><Check size={13}/> Selected</span>}</div><div className="route-mini-line"><span/><b>{route.timings[0]}</b><div/><b>{route.timings.at(-1)}</b><span className="end"/></div><div className="route-card-meta"><span><MapPin size={14}/>{route.stops.length} stops</span><span><BusFront size={14}/>{bus?.available ?? 40} seats</span></div>{!publicView&&<button className="route-use">Use this route <ArrowRight size={14}/></button>}</MagicCard>; }
function RouteTimeline({ route }) { return <div className="route-timeline">{route.stops.map((stop,i)=><div className={`timeline-stop ${i===0?'first':''} ${i===route.stops.length-1?'last':''}`} key={stop}><span className="timeline-dot"/><div className="timeline-copy"><b>{stop}</b><small>{route.timings[i]}</small></div></div>)}</div>; }
function BoardingPage({ route, bus, queue, onJoinQueue, onLeaveQueue, onBoard }) { const canBoard=queue?.position===1; return <div><PageIntro eyebrow="BOARDING" title="Get on without the scramble." text="Your place in the queue is live. Boarding follows first-in, first-out."/><div className="boarding-grid"><MagicCard className="queue-hero"><div className="queue-label"><span className="live-dot"/> LIVE QUEUE · BUS 0{bus.busNumber}</div><h2>{queue?.position ? `You're #${queue.position}` : 'Ready when you are.'}</h2><p>{queue?.position ? `${queue.waiting} student${queue.waiting===1?'':'s'} currently in this route's boarding queue.` : `Join the ${route.name} queue when you're near your pickup.`}</p><div className="queue-number"><b>{queue?.position || '—'}</b><span>{queue?.position ? 'position' : 'not queued'}</span></div><div className="queue-actions">{!queue?.position ? <ShimmerButton onClick={onJoinQueue}>Join queue <ArrowRight size={15}/></ShimmerButton> : <>{canBoard ? <ShimmerButton onClick={onBoard}>Board now <Check size={15}/></ShimmerButton> : <button className="wide-soft-btn" disabled>Waiting for your turn</button>}<button className="text-btn danger" onClick={onLeaveQueue}>Leave queue</button></>}</div></MagicCard><MagicCard><span className="eyebrow">BOARDING RULE</span><h3>Fair by design.</h3><p className="card-copy">CAMPUSRIDE boards the student at position #1 first. If you're #2 or later, the board action stays locked until your turn.</p><div className="boarding-rule"><span>01</span><div><b>Join</b><small>Choose your place</small></div><ArrowRight size={15}/><span>02</span><div><b>Wait</b><small>Watch your position</small></div><ArrowRight size={15}/><span>03</span><div><b>Board</b><small>When you're first</small></div></div></MagicCard></div></div>; }
function TravelPage({ fees, currentRoute, session }) { return <div><PageIntro eyebrow="TRAVEL & FEES" title="Your transport, clearly tracked." text="Travel days and fee totals live together so you always know where you stand."/><div className="fee-hero"><div><span className="eyebrow">CURRENT TOTAL</span><h2>₹{fees?.total ?? 0}</h2><p>{fees?.travelDays ?? 0} travel day{fees?.travelDays===1?'':'s'} recorded</p></div><div className="fee-location"><MapPin size={17}/><span>Boarding from<b>{fees?.boardingLocation || session.boardingLocation}</b></span></div></div><div className="fee-grid"><MagicCard><span className="eyebrow">RATE</span><h3>₹{fees?.dailyRate ?? 0}<small> / travel day</small></h3><p className="card-copy">Your daily rate is based on your registered boarding location.</p></MagicCard><MagicCard><span className="eyebrow">TRAVEL DAYS</span><h3>{fees?.travelDays ?? 0}</h3><p className="card-copy">Each successful boarding can add a travel day to your record.</p></MagicCard><MagicCard><span className="eyebrow">ROUTE</span><h3>{currentRoute.name}</h3><p className="card-copy">{currentRoute.area} → University · {currentRoute.stops.length} stops.</p></MagicCard></div><div className="fee-note"><CreditCard size={17}/><div><b>Keep it simple</b><p>Fees are calculated from the rate attached to your registered pickup and your recorded travel days.</p></div></div></div>; }
function UpdatesPage({ updates, modes }) { return <div><PageIntro eyebrow="UPDATES" title="What’s happening on campus." text="Transport notices and special operating modes appear here."/><div className="updates-list">{updates.length===0 ? <EmptyState icon={<Bell/>} title="No new transport alerts" text="Everything is quiet right now. We'll show important campus transport updates here."/> : updates.map((u,i)=><MagicCard key={i} className="update-card"><span className="update-icon"><Bell size={17}/></span><div><b>{u.title || 'Campus update'}</b><p>{u.message}</p></div><small>Live</small></MagicCard>)}</div>{modes.length>0&&<div className="mode-banner"><CloudRain size={19}/><div><b>Special transport mode active</b><p>{modes.join(' · ')}</p></div></div>}</div>; }
function ProfilePage({ session, route }) { return <div><PageIntro eyebrow="PROFILE" title="Your student identity." text="This is the information connected to your transport account."/><MagicCard className="profile-card"><div className="profile-avatar">{session.name?.slice(0,1).toUpperCase()}</div><div className="profile-main"><span className="eyebrow">STUDENT</span><h2>{session.name}</h2><p>{session.email}</p></div><span className="verified"><ShieldCheck size={15}/> Registered</span><div className="profile-fields"><InfoRow label="Student ID" value={session.id}/><InfoRow label="Route" value={route.name}/><InfoRow label="Boarding stop" value={session.boardingLocation}/><InfoRow label="Email" value={session.email}/></div></MagicCard></div>; }
function InfoRow({label,value}) { return <div><span>{label}</span><b>{value || '—'}</b></div>; }
function SettingsPage({ notify }) { const [density,setDensity]=useState(localStorage.getItem('campusride_density')||'comfortable'); const [theme,setTheme]=useState(localStorage.getItem('campusride_theme')||'light'); const changeTheme=v=>{setTheme(v);localStorage.setItem('campusride_theme',v);document.documentElement.dataset.theme=v;notify(`${v==='dark'?'Dark':'Light'} theme enabled.`,'info')}; const changeDensity=v=>{setDensity(v);localStorage.setItem('campusride_density',v);document.documentElement.dataset.density=v}; return <div><PageIntro eyebrow="SETTINGS" title="Make CAMPUSRIDE yours." text="Small preferences that actually change how the app feels."/><div className="settings-list"><MagicCard><div className="setting-row"><div><b>Appearance</b><p>Choose the interface theme.</p></div><div className="segmented"><button className={theme==='light'?'on':''} onClick={()=>changeTheme('light')}>Light</button><button className={theme==='dark'?'on':''} onClick={()=>changeTheme('dark')}>Dark</button></div></div></MagicCard><MagicCard><div className="setting-row"><div><b>Information density</b><p>Control how much breathing room cards use.</p></div><div className="segmented"><button className={density==='comfortable'?'on':''} onClick={()=>changeDensity('comfortable')}>Comfort</button><button className={density==='compact'?'on':''} onClick={()=>changeDensity('compact')}>Compact</button></div></div></MagicCard><MagicCard><div className="setting-row"><div><b>Live refresh</b><p>Route and queue data refresh automatically while you're signed in.</p></div><span className="setting-enabled"><Check size={14}/> Enabled</span></div></MagicCard></div></div>; }
function PageIntro({eyebrow,title,text,action}) { return <div className="page-intro"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{text}</p></div>{action}</div>; }
function BusSwitcher({buses,selected,onChange}) { return <select className="bus-switcher" value={selected} onChange={e=>onChange(Number(e.target.value))}>{(buses.length?buses:ROUTES.map(r=>({busNumber:r.busNumber}))).map(b=><option key={b.busNumber} value={b.busNumber}>Bus 0{b.busNumber}</option>)}</select>; }
function EmptyState({icon,title,text}) { return <div className="empty-state">{icon}<h3>{title}</h3><p>{text}</p></div>; }

const root = createRoot(document.getElementById('root'));
root.render(<App/>);

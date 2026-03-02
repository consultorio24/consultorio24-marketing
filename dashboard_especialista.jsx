import { useState, useEffect, useRef } from "react";

// ─── FONTS ───────────────────────────────────────────────────
const FONT = `@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&display=swap');`;

// ─── THEME ───────────────────────────────────────────────────
const T = {
  bg:       "#F5F3EE",
  bgCard:   "#FFFFFF",
  bgDark:   "#141210",
  ink:      "#141210",
  inkMid:   "#6B6560",
  inkLight: "#B5B0AA",
  teal:     "#0A7B6C",
  tealPale: "#EAF4F2",
  tealDark: "#085C50",
  gold:     "#C4963A",
  goldPale: "#FBF4E8",
  red:      "#D94F3D",
  redPale:  "#FDF0EE",
  green:    "#3D9970",
  greenPale:"#EDF7F2",
  border:   "#E8E4DC",
  shadow:   "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)",
  shadowMd: "0 4px 24px rgba(0,0,0,0.08)",
};

// ─── MOCK DATA ────────────────────────────────────────────────
const SPECIALIST = {
  name: "Dra. Sofía Ramírez Vega",
  specialty: "Psicología Clínica",
  email: "sofia@consultorio24.com",
  slug: "sofia-ramirez",
  price: 950,
  photo: null,
  visibility: "PUBLIC",
  availability: "ACTIVE",
  consultationsThisMonth: 18,
  stripeConnected: true,
};

const TODAY_APPOINTMENTS = [
  { id:"a1", time:"09:00", patient:"Carlos Mendoza", specialty:"Primera consulta", status:"PAID", paid:true, dailyRoom:"c24-a1x9k2" },
  { id:"a2", time:"10:30", patient:"Ana García López", specialty:"Seguimiento mensual", status:"IN_PROGRESS", paid:true, dailyRoom:"c24-a2y7m4" },
  { id:"a3", time:"12:00", patient:"Roberto Jiménez", specialty:"Evaluación inicial", status:"PAID", paid:true, dailyRoom:null },
  { id:"a4", time:"14:30", patient:"María Torres", specialty:"Sesión de cierre", status:"HOLD", paid:false, dailyRoom:null },
  { id:"a5", time:"16:00", patient:"Jorge Salinas", specialty:"Primera consulta", status:"COMPLETED_AUTO", paid:true, dailyRoom:"c24-a5z3n8" },
];

const WEEK_EVENTS = {
  "Mon": [
    { time:"09:00", patient:"Carlos M.", status:"COMPLETED_AUTO" },
    { time:"11:00", patient:"Luisa R.", status:"COMPLETED_AUTO" },
  ],
  "Tue": [
    { time:"10:00", patient:"Fernando S.", status:"COMPLETED_AUTO" },
    { time:"15:00", patient:"Elena V.", status:"NO_SHOW_PATIENT" },
  ],
  "Wed": [
    { time:"09:00", patient:"Carlos M.", status:"PAID" },
    { time:"10:30", patient:"Ana G.", status:"IN_PROGRESS" },
    { time:"12:00", patient:"Roberto J.", status:"PAID" },
    { time:"14:30", patient:"María T.", status:"HOLD" },
    { time:"16:00", patient:"Jorge S.", status:"COMPLETED_AUTO" },
  ],
  "Thu": [
    { time:"09:30", patient:"Valeria H.", status:"PAID" },
    { time:"11:00", patient:"Diego P.", status:"PAID" },
    { time:"14:00", patient:"Carla M.", status:"PAID" },
  ],
  "Fri": [
    { time:"10:00", patient:"Sofía L.", status:"PAID" },
    { time:"12:30", patient:"Miguel A.", status:"PAID" },
  ],
  "Sat": [],
  "Sun": [],
};

const EARNINGS = {
  thisWeek:   { gross: 9500, fee: 475, net: 9025, count: 10 },
  lastWeek:   { gross: 13300, fee: 665, net: 12635, count: 14, paid: true },
  thisMonth:  { gross: 22800, fee: 1140, net: 21660, count: 24 },
  pending:    12635,
  nextPayout: "Viernes 28 feb",
};

const RECENT_TRANSACTIONS = [
  { id:"t1", date:"Hoy 16:00", patient:"Jorge Salinas", amount:950, fee:47.50, net:902.50, status:"COMPLETED_AUTO" },
  { id:"t2", date:"Hoy 10:30", patient:"Ana García", amount:950, fee:47.50, net:902.50, status:"IN_PROGRESS" },
  { id:"t3", date:"Mar 14:30", patient:"Elena Vargas", amount:950, fee:0, net:950, status:"NO_SHOW_PATIENT" },
  { id:"t4", date:"Mar 10:00", patient:"Fernando S.", amount:950, fee:47.50, net:902.50, status:"COMPLETED_AUTO" },
  { id:"t5", date:"Lun 11:00", patient:"Luisa Ramos", amount:950, fee:47.50, net:902.50, status:"COMPLETED_AUTO" },
];

// ─── HELPERS ──────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  HOLD:             { label:"Pendiente pago", color:T.gold,    bg:T.goldPale,  dot:"#C4963A" },
  PENDING_PAYMENT:  { label:"SPEI pendiente", color:T.gold,    bg:T.goldPale,  dot:"#C4963A" },
  PAID:             { label:"Confirmada",     color:T.teal,    bg:T.tealPale,  dot:T.teal    },
  IN_PROGRESS:      { label:"En curso",       color:T.green,   bg:T.greenPale, dot:T.green   },
  COMPLETED_AUTO:   { label:"Completada",     color:T.inkMid,  bg:"#F0EDE8",   dot:T.inkMid  },
  NO_SHOW_PATIENT:  { label:"No-show paciente",color:T.gold,   bg:T.goldPale,  dot:T.gold    },
  NO_SHOW_DOCTOR:   { label:"No-show doctor", color:T.red,     bg:T.redPale,   dot:T.red     },
  CANCELLED_BY_PATIENT:{ label:"Cancelada",   color:T.red,     bg:T.redPale,   dot:T.red     },
  REQUIRES_REVIEW:  { label:"En revisión",    color:T.red,     bg:T.redPale,   dot:T.red     },
  EXPIRED:          { label:"Expirada",       color:T.inkLight,bg:"#F5F3EE",   dot:T.inkLight},
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG["EXPIRED"];
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", gap:5,
      background:cfg.bg, color:cfg.color,
      fontSize:".72rem", fontWeight:600, padding:"3px 9px", borderRadius:50,
      letterSpacing:".02em", whiteSpace:"nowrap",
    }}>
      <span style={{width:5,height:5,borderRadius:"50%",background:cfg.dot,
        boxShadow:status==="IN_PROGRESS"?`0 0 0 3px ${T.green}33`:undefined}}/>
      {cfg.label}
    </span>
  );
}

function fmt(n: number) {
  return n.toLocaleString("es-MX", { minimumFractionDigits:2, maximumFractionDigits:2 });
}

// ─── OTP LOGIN ────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [step, setStep] = useState<"email"|"otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["","","","","",""]);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [shake, setShake] = useState(false);
  const inputs = useRef<(HTMLInputElement|null)[]>([]);

  function sendOtp() {
    if (!email.includes("@")) return;
    setLoading(true);
    setTimeout(() => { setLoading(false); setStep("otp"); setSent(true); }, 1200);
  }

  function handleOtpChange(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) inputs.current[i+1]?.focus();
    if (next.every(d => d !== "") ) {
      setTimeout(() => {
        if (next.join("") === "123456") { onLogin(); }
        else { setShake(true); setOtp(["","","","","",""]); inputs.current[0]?.focus(); setTimeout(()=>setShake(false),500); }
      }, 200);
    }
  }

  function handleOtpKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[i] && i > 0) inputs.current[i-1]?.focus();
  }

  const cardStyle: React.CSSProperties = {
    background:"#fff", borderRadius:20, padding:"44px 40px",
    boxShadow:"0 8px 48px rgba(0,0,0,0.10)", width:"100%", maxWidth:400,
    fontFamily:"'Geist',sans-serif",
  };

  return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"center",
      justifyContent:"center",padding:24,fontFamily:"'Geist',sans-serif"}}>
      <style>{FONT}</style>

      <div style={cardStyle}>
        {/* Logo */}
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:32}}>
          <div style={{width:36,height:36,background:T.teal,borderRadius:9,display:"flex",
            alignItems:"center",justifyContent:"center"}}>
            <svg viewBox="0 0 24 24" style={{width:18,height:18,fill:"white"}}>
              <rect x="11" y="6" width="2" height="12"/><rect x="6" y="11" width="12" height="2"/>
            </svg>
          </div>
          <span style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.2rem",color:T.ink}}>
            Consultorio24
          </span>
        </div>

        {step === "email" ? (
          <>
            <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.8rem",color:T.ink,
              marginBottom:8,lineHeight:1.2}}>
              Bienvenido de vuelta
            </h1>
            <p style={{color:T.inkMid,fontSize:".9rem",marginBottom:28,lineHeight:1.5}}>
              Ingresa tu email y te enviamos un código de acceso.
            </p>
            <label style={{display:"block",fontSize:".78rem",fontWeight:600,
              color:T.inkMid,marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>
              Email
            </label>
            <input
              type="email" value={email}
              onChange={e=>setEmail(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&sendOtp()}
              placeholder="tu@email.com"
              style={{width:"100%",padding:"11px 14px",border:`1.5px solid ${T.border}`,
                borderRadius:9,fontFamily:"'Geist',sans-serif",fontSize:".95rem",
                color:T.ink,background:T.bg,outline:"none",boxSizing:"border-box",marginBottom:16}}
            />
            <button onClick={sendOtp} disabled={loading||!email.includes("@")}
              style={{width:"100%",background:T.teal,color:"#fff",border:"none",
                padding:"12px",borderRadius:9,fontWeight:600,fontSize:".95rem",
                cursor:email.includes("@")?"pointer":"not-allowed",fontFamily:"'Geist',sans-serif",
                opacity:email.includes("@")?1:.5,transition:"opacity .2s"}}>
              {loading ? "Enviando..." : "Enviar código →"}
            </button>
          </>
        ) : (
          <>
            <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.8rem",color:T.ink,
              marginBottom:8,lineHeight:1.2}}>
              Revisa tu email
            </h1>
            <p style={{color:T.inkMid,fontSize:".9rem",marginBottom:6,lineHeight:1.5}}>
              Enviamos un código de 6 dígitos a
            </p>
            <p style={{color:T.teal,fontWeight:600,fontSize:".9rem",marginBottom:28}}>{email}</p>

            <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:24,
              animation:shake?"shake .4s ease":undefined}}>
              {otp.map((d,i)=>(
                <input key={i} ref={el=>inputs.current[i]=el}
                  type="text" inputMode="numeric" maxLength={1} value={d}
                  onChange={e=>handleOtpChange(i,e.target.value)}
                  onKeyDown={e=>handleOtpKeyDown(i,e)}
                  style={{width:44,height:52,textAlign:"center",border:`1.5px solid ${d?T.teal:T.border}`,
                    borderRadius:9,fontSize:"1.4rem",fontWeight:700,color:T.ink,
                    fontFamily:"'Geist',sans-serif",background:d?T.tealPale:T.bg,outline:"none",
                    transition:"all .15s"}}
                />
              ))}
            </div>
            <p style={{textAlign:"center",color:T.inkLight,fontSize:".8rem",marginBottom:20}}>
              💡 Demo: escribe <strong>123456</strong>
            </p>
            <button onClick={()=>{setStep("email");setOtp(["","","","","",""])}}
              style={{width:"100%",background:"transparent",color:T.inkMid,border:`1px solid ${T.border}`,
                padding:"10px",borderRadius:9,fontSize:".88rem",cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
              ← Cambiar email
            </button>
          </>
        )}
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`}</style>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────
const NAV = [
  { id:"today",    icon:"📅", label:"Hoy" },
  { id:"calendar", icon:"🗓", label:"Agenda" },
  { id:"earnings", icon:"💰", label:"Ingresos" },
  { id:"profile",  icon:"⚙️", label:"Perfil" },
];

function Sidebar({ active, setActive, specialist }: any) {
  return (
    <div style={{width:220,background:T.bgDark,display:"flex",flexDirection:"column",
      height:"100%",flexShrink:0,fontFamily:"'Geist',sans-serif"}}>
      {/* Logo */}
      <div style={{padding:"22px 20px 18px",borderBottom:"1px solid rgba(255,255,255,.07)"}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}>
          <div style={{width:30,height:30,background:T.teal,borderRadius:7,display:"flex",
            alignItems:"center",justifyContent:"center"}}>
            <svg viewBox="0 0 24 24" style={{width:15,height:15,fill:"white"}}>
              <rect x="11" y="6" width="2" height="12"/><rect x="6" y="11" width="12" height="2"/>
            </svg>
          </div>
          <span style={{fontFamily:"'Instrument Serif',serif",color:"#fff",fontSize:"1rem"}}>
            Consultorio24
          </span>
        </div>
      </div>

      {/* Specialist info */}
      <div style={{padding:"18px 20px",borderBottom:"1px solid rgba(255,255,255,.07)"}}>
        <div style={{width:40,height:40,background:T.teal+"44",borderRadius:"50%",
          display:"flex",alignItems:"center",justifyContent:"center",
          fontSize:"1.1rem",marginBottom:10}}>👩‍⚕️</div>
        <div style={{fontFamily:"'Instrument Serif',serif",color:"#fff",fontSize:".95rem",
          lineHeight:1.3,marginBottom:3}}>{specialist.name}</div>
        <div style={{color:"rgba(255,255,255,.4)",fontSize:".75rem"}}>{specialist.specialty}</div>
        <div style={{display:"inline-flex",alignItems:"center",gap:5,marginTop:8,
          background:"rgba(61,153,112,.2)",borderRadius:50,padding:"3px 9px"}}>
          <span style={{width:5,height:5,borderRadius:"50%",background:T.green,
            boxShadow:`0 0 0 3px ${T.green}44`}}/>
          <span style={{color:T.green,fontSize:".7rem",fontWeight:600}}>Activo</span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{padding:"10px 10px",flex:1}}>
        {NAV.map(n=>(
          <button key={n.id} onClick={()=>setActive(n.id)}
            style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",
              padding:"10px 12px",borderRadius:8,border:"none",cursor:"pointer",
              fontFamily:"'Geist',sans-serif",fontSize:".88rem",marginBottom:2,transition:"all .15s",
              background:active===n.id?"rgba(10,123,108,.25)":"transparent",
              color:active===n.id?"#fff":"rgba(255,255,255,.45)",
              fontWeight:active===n.id?600:400}}>
            <span style={{fontSize:"1rem"}}>{n.icon}</span>
            {n.label}
            {n.id==="today" && (
              <span style={{marginLeft:"auto",background:T.teal,color:"#fff",
                fontSize:".65rem",fontWeight:700,padding:"2px 7px",borderRadius:50}}>
                {TODAY_APPOINTMENTS.filter(a=>["PAID","IN_PROGRESS"].includes(a.status)).length}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div style={{padding:"14px 20px",borderTop:"1px solid rgba(255,255,255,.07)"}}>
        <div style={{color:"rgba(255,255,255,.25)",fontSize:".7rem"}}>V1.0 · Modo demo</div>
      </div>
    </div>
  );
}

// ─── TODAY VIEW ───────────────────────────────────────────────
function TodayView() {
  const [activeRoom, setActiveRoom] = useState<string|null>(null);
  const [copied, setCopied] = useState<string|null>(null);
  const now = new Date();

  function copyLink(id: string) {
    setCopied(id);
    setTimeout(()=>setCopied(null), 2000);
  }

  const upcoming = TODAY_APPOINTMENTS.filter(a=>["PAID","HOLD"].includes(a.status));
  const inProgress = TODAY_APPOINTMENTS.filter(a=>a.status==="IN_PROGRESS");
  const done = TODAY_APPOINTMENTS.filter(a=>["COMPLETED_AUTO","NO_SHOW_PATIENT"].includes(a.status));

  return (
    <div style={{padding:"28px 32px",fontFamily:"'Geist',sans-serif",maxWidth:860}}>
      {/* Header */}
      <div style={{marginBottom:28}}>
        <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.9rem",color:T.ink,
          marginBottom:4}}>
          Buenos días, Dra. Ramírez 👋
        </h1>
        <p style={{color:T.inkMid,fontSize:".9rem"}}>
          {now.toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
        </p>
      </div>

      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:28}}>
        {[
          { label:"Citas hoy",        value:"5",      sub:"2 pendientes",    icon:"📅", color:T.teal    },
          { label:"En curso",         value:inProgress.length.toString(), sub:"sala abierta", icon:"🟢", color:T.green },
          { label:"Completadas",      value:done.length.toString(), sub:"hoy", icon:"✅", color:T.inkMid },
          { label:"Ingresos hoy",     value:"$2,850", sub:"estimado neto",   icon:"💰", color:T.gold    },
        ].map((s,i)=>(
          <div key={i} style={{background:T.bgCard,borderRadius:12,padding:"16px 18px",
            border:`1px solid ${T.border}`,boxShadow:T.shadow}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <span style={{fontSize:"1.2rem"}}>{s.icon}</span>
              <span style={{fontSize:".7rem",color:T.inkLight,fontWeight:500}}>{s.sub}</span>
            </div>
            <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.6rem",color:T.ink,
              lineHeight:1,marginBottom:4}}>{s.value}</div>
            <div style={{fontSize:".75rem",color:T.inkMid,fontWeight:500}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* In progress alert */}
      {inProgress.length > 0 && (
        <div style={{background:T.greenPale,border:`1px solid ${T.green}33`,borderRadius:12,
          padding:"14px 18px",marginBottom:20,display:"flex",alignItems:"center",
          justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{width:8,height:8,borderRadius:"50%",background:T.green,
              boxShadow:`0 0 0 4px ${T.green}33`,display:"inline-block"}}/>
            <span style={{fontWeight:600,color:T.green,fontSize:".9rem"}}>
              Consulta en curso — {inProgress[0].patient}
            </span>
          </div>
          <button onClick={()=>setActiveRoom(inProgress[0].dailyRoom)}
            style={{background:T.green,color:"#fff",border:"none",padding:"7px 16px",
              borderRadius:7,fontWeight:600,fontSize:".82rem",cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
            🟢 Regresar a la sala
          </button>
        </div>
      )}

      {/* Appointments list */}
      <div style={{background:T.bgCard,borderRadius:14,border:`1px solid ${T.border}`,
        boxShadow:T.shadow,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${T.border}`,
          display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.1rem",color:T.ink}}>
            Citas de hoy
          </h2>
          <span style={{color:T.inkLight,fontSize:".78rem"}}>{TODAY_APPOINTMENTS.length} citas</span>
        </div>

        {TODAY_APPOINTMENTS.map((appt,i)=>(
          <div key={appt.id} style={{
            padding:"16px 20px",
            borderBottom:i<TODAY_APPOINTMENTS.length-1?`1px solid ${T.border}`:undefined,
            display:"flex",alignItems:"center",gap:16,
            background:appt.status==="IN_PROGRESS"?T.greenPale:undefined,
            transition:"background .2s",
          }}>
            {/* Time */}
            <div style={{minWidth:48,textAlign:"center"}}>
              <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.1rem",
                color:T.ink,lineHeight:1}}>{appt.time}</div>
            </div>

            <div style={{width:1,height:40,background:T.border}}/>

            {/* Info */}
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                <span style={{fontWeight:600,color:T.ink,fontSize:".92rem"}}>{appt.patient}</span>
                <StatusBadge status={appt.status}/>
                {appt.paid && (
                  <span style={{background:T.tealPale,color:T.teal,fontSize:".68rem",
                    fontWeight:600,padding:"2px 7px",borderRadius:50}}>💳 Pagado</span>
                )}
              </div>
              <div style={{color:T.inkMid,fontSize:".8rem"}}>{appt.specialty}</div>
            </div>

            {/* Actions */}
            <div style={{display:"flex",gap:7,alignItems:"center"}}>
              {["PAID"].includes(appt.status) && (
                <>
                  <button onClick={()=>copyLink(appt.id)}
                    style={{padding:"7px 12px",borderRadius:7,border:`1px solid ${T.border}`,
                      background:"transparent",cursor:"pointer",fontSize:".78rem",
                      color:T.inkMid,fontFamily:"'Geist',sans-serif",fontWeight:500}}>
                    {copied===appt.id?"✓ Copiado":"🔗 Link"}
                  </button>
                  <button onClick={()=>setActiveRoom(`demo-room-${appt.id}`)}
                    style={{padding:"7px 16px",borderRadius:7,border:"none",
                      background:T.teal,color:"#fff",cursor:"pointer",fontSize:".82rem",
                      fontFamily:"'Geist',sans-serif",fontWeight:600}}>
                    📹 Iniciar
                  </button>
                </>
              )}
              {appt.status==="IN_PROGRESS" && (
                <button onClick={()=>setActiveRoom(appt.dailyRoom)}
                  style={{padding:"7px 16px",borderRadius:7,border:"none",
                    background:T.green,color:"#fff",cursor:"pointer",fontSize:".82rem",
                    fontFamily:"'Geist',sans-serif",fontWeight:600}}>
                  🟢 Regresar
                </button>
              )}
              {appt.status==="HOLD" && (
                <span style={{color:T.gold,fontSize:".8rem",fontWeight:500}}>Esperando pago</span>
              )}
              {appt.status==="COMPLETED_AUTO" && (
                <span style={{color:T.inkLight,fontSize:".8rem"}}>✓ Completada</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Daily room overlay */}
      {activeRoom && (
        <div style={{position:"fixed",inset:0,zIndex:100,background:"rgba(0,0,0,0.85)",
          display:"flex",flexDirection:"column"}}>
          <div style={{background:T.bgDark,padding:"12px 20px",display:"flex",
            alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <span style={{width:8,height:8,borderRadius:"50%",background:T.green,
                boxShadow:`0 0 0 3px ${T.green}44`}}/>
              <span style={{fontFamily:"'Geist',sans-serif",fontWeight:600,color:"#fff",fontSize:".9rem"}}>
                Consulta en curso — Consultorio24
              </span>
            </div>
            <button onClick={()=>setActiveRoom(null)}
              style={{background:T.red,color:"#fff",border:"none",padding:"7px 16px",
                borderRadius:7,fontWeight:600,cursor:"pointer",fontFamily:"'Geist',sans-serif",fontSize:".82rem"}}>
              ✕ Terminar consulta
            </button>
          </div>
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <div style={{background:"rgba(255,255,255,.05)",borderRadius:16,padding:40,
              textAlign:"center",border:"1px solid rgba(255,255,255,.1)"}}>
              <div style={{fontSize:"3rem",marginBottom:16}}>📹</div>
              <p style={{color:"rgba(255,255,255,.6)",fontFamily:"'Geist',sans-serif",fontSize:".9rem",
                marginBottom:8}}>Sala Daily.co</p>
              <p style={{color:"rgba(255,255,255,.3)",fontFamily:"'Geist',sans-serif",fontSize:".78rem"}}>
                {activeRoom}
              </p>
              <p style={{color:"rgba(255,255,255,.4)",fontFamily:"'Geist',sans-serif",fontSize:".75rem",
                marginTop:16}}>Conecta tu API key de Daily para activar videollamadas reales</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CALENDAR VIEW ────────────────────────────────────────────
function CalendarView() {
  const days = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
  const dayKeys = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const today = "Wed";

  return (
    <div style={{padding:"28px 32px",fontFamily:"'Geist',sans-serif"}}>
      <div style={{marginBottom:24}}>
        <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.9rem",color:T.ink,marginBottom:4}}>
          Agenda semanal
        </h1>
        <p style={{color:T.inkMid,fontSize:".9rem"}}>17 – 23 de febrero 2025</p>
      </div>

      {/* Week grid */}
      <div style={{background:T.bgCard,borderRadius:14,border:`1px solid ${T.border}`,
        boxShadow:T.shadow,overflow:"hidden"}}>
        {/* Day headers */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",borderBottom:`1px solid ${T.border}`}}>
          {days.map((d,i)=>(
            <div key={d} style={{padding:"12px 8px",textAlign:"center",
              background:dayKeys[i]===today?T.tealPale:undefined,
              borderRight:i<6?`1px solid ${T.border}`:undefined}}>
              <div style={{fontSize:".72rem",fontWeight:600,color:T.inkLight,
                textTransform:"uppercase",letterSpacing:".06em",marginBottom:4}}>{d}</div>
              <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.3rem",
                color:dayKeys[i]===today?T.teal:T.ink,fontWeight:dayKeys[i]===today?700:400}}>
                {17+i}
              </div>
              {dayKeys[i]===today && (
                <div style={{width:5,height:5,borderRadius:"50%",background:T.teal,
                  margin:"4px auto 0"}}/>
              )}
            </div>
          ))}
        </div>

        {/* Events */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",minHeight:340}}>
          {dayKeys.map((dk,i)=>(
            <div key={dk} style={{
              borderRight:i<6?`1px solid ${T.border}`:undefined,
              padding:"10px 6px",
              background:dk===today?"rgba(10,123,108,.02)":undefined,
            }}>
              {(WEEK_EVENTS[dk as keyof typeof WEEK_EVENTS]||[]).map((ev,j)=>(
                <div key={j} style={{
                  background:ev.status==="IN_PROGRESS"?T.green
                    :ev.status==="COMPLETED_AUTO"?"#F0EDE8"
                    :ev.status==="NO_SHOW_PATIENT"?T.goldPale
                    :T.tealPale,
                  borderRadius:6,padding:"5px 7px",marginBottom:5,cursor:"default",
                  borderLeft:`2px solid ${
                    ev.status==="IN_PROGRESS"?T.green
                    :ev.status==="COMPLETED_AUTO"?T.inkLight
                    :ev.status==="NO_SHOW_PATIENT"?T.gold
                    :T.teal}`,
                }}>
                  <div style={{fontSize:".68rem",fontWeight:600,
                    color:ev.status==="IN_PROGRESS"?"#fff":T.inkMid,marginBottom:2}}>
                    {ev.time}
                  </div>
                  <div style={{fontSize:".72rem",
                    color:ev.status==="IN_PROGRESS"?"rgba(255,255,255,.85)":T.ink,
                    fontWeight:500,lineHeight:1.3}}>
                    {ev.patient}
                  </div>
                </div>
              ))}
              {(WEEK_EVENTS[dk as keyof typeof WEEK_EVENTS]||[]).length===0 && (
                <div style={{height:40,display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <span style={{color:T.border,fontSize:".75rem"}}>—</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div style={{display:"flex",gap:16,marginTop:16,flexWrap:"wrap"}}>
        {[
          {color:T.teal,bg:T.tealPale,label:"Confirmada"},
          {color:T.green,bg:T.green,label:"En curso"},
          {color:T.inkLight,bg:"#F0EDE8",label:"Completada"},
          {color:T.gold,bg:T.goldPale,label:"No-show paciente"},
        ].map((l,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",gap:6}}>
            <div style={{width:10,height:10,borderRadius:2,background:l.bg,
              border:`1.5px solid ${l.color}`}}/>
            <span style={{fontSize:".75rem",color:T.inkMid}}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── EARNINGS VIEW ────────────────────────────────────────────
function EarningsView() {
  return (
    <div style={{padding:"28px 32px",fontFamily:"'Geist',sans-serif",maxWidth:900}}>
      <div style={{marginBottom:24}}>
        <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.9rem",color:T.ink,marginBottom:4}}>
          Ingresos y pagos
        </h1>
        <p style={{color:T.inkMid,fontSize:".9rem"}}>Febrero 2025</p>
      </div>

      {/* Payout banner */}
      <div style={{background:`linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
        borderRadius:14,padding:"20px 24px",marginBottom:24,
        display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <p style={{color:"rgba(255,255,255,.65)",fontSize:".78rem",fontWeight:600,
            textTransform:"uppercase",letterSpacing:".06em",marginBottom:6}}>
            Próximo pago
          </p>
          <p style={{fontFamily:"'Instrument Serif',serif",fontSize:"2rem",
            color:"#fff",lineHeight:1,marginBottom:4}}>
            ${fmt(EARNINGS.pending)} MXN
          </p>
          <p style={{color:"rgba(255,255,255,.6)",fontSize:".82rem"}}>
            Se transfiere el {EARNINGS.nextPayout} vía Stripe Connect
          </p>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{background:"rgba(255,255,255,.12)",borderRadius:9,padding:"10px 16px"}}>
            <p style={{color:"rgba(255,255,255,.6)",fontSize:".72rem",marginBottom:2}}>Semana anterior</p>
            <p style={{color:"#fff",fontWeight:700,fontSize:".95rem"}}>Pagado ✓</p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14,marginBottom:24}}>
        {[
          { label:"Esta semana", count:EARNINGS.thisWeek.count,
            gross:EARNINGS.thisWeek.gross, fee:EARNINGS.thisWeek.fee, net:EARNINGS.thisWeek.net },
          { label:"Semana anterior", count:EARNINGS.lastWeek.count,
            gross:EARNINGS.lastWeek.gross, fee:EARNINGS.lastWeek.fee, net:EARNINGS.lastWeek.net, paid:true },
          { label:"Este mes", count:EARNINGS.thisMonth.count,
            gross:EARNINGS.thisMonth.gross, fee:EARNINGS.thisMonth.fee, net:EARNINGS.thisMonth.net },
        ].map((s,i)=>(
          <div key={i} style={{background:T.bgCard,borderRadius:12,padding:"18px 20px",
            border:`1px solid ${T.border}`,boxShadow:T.shadow}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <span style={{fontSize:".78rem",fontWeight:600,color:T.inkMid}}>{s.label}</span>
              {s.paid && <span style={{background:T.greenPale,color:T.green,fontSize:".68rem",
                fontWeight:700,padding:"2px 8px",borderRadius:50}}>✓ Pagado</span>}
            </div>
            <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.7rem",color:T.ink,
              lineHeight:1,marginBottom:12}}>${fmt(s.net)}</div>
            <div style={{display:"flex",flexDirection:"column",gap:5}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <span style={{fontSize:".75rem",color:T.inkLight}}>{s.count} consultas</span>
                <span style={{fontSize:".75rem",color:T.inkLight}}>Bruto: ${fmt(s.gross)}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <span style={{fontSize:".75rem",color:T.inkLight}}>Comisión C24</span>
                <span style={{fontSize:".75rem",color:T.red}}>-${fmt(s.fee)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Fee notice */}
      <div style={{background:T.tealPale,border:`1px solid ${T.teal}22`,borderRadius:10,
        padding:"10px 16px",marginBottom:24,display:"flex",gap:8,alignItems:"center"}}>
        <span style={{fontSize:"1rem"}}>💡</span>
        <span style={{fontSize:".82rem",color:T.teal}}>
          Con <strong>18 consultas</strong> este mes usas la tasa estándar del <strong>5%</strong>.
          A partir de la consulta 20 baja automáticamente a <strong>4.3%</strong>.
        </span>
      </div>

      {/* Transactions */}
      <div style={{background:T.bgCard,borderRadius:14,border:`1px solid ${T.border}`,
        boxShadow:T.shadow,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${T.border}`}}>
          <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.1rem",color:T.ink}}>
            Movimientos recientes
          </h2>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"#FAFAF8"}}>
              {["Fecha","Paciente","Monto","Comisión","Neto","Estado"].map(h=>(
                <th key={h} style={{padding:"10px 16px",textAlign:"left",fontSize:".72rem",
                  fontWeight:700,color:T.inkLight,textTransform:"uppercase",letterSpacing:".06em",
                  borderBottom:`1px solid ${T.border}`}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RECENT_TRANSACTIONS.map((tx,i)=>(
              <tr key={tx.id} style={{borderBottom:i<RECENT_TRANSACTIONS.length-1?`1px solid ${T.border}`:undefined}}>
                <td style={{padding:"12px 16px",fontSize:".82rem",color:T.inkMid}}>{tx.date}</td>
                <td style={{padding:"12px 16px",fontSize:".88rem",color:T.ink,fontWeight:500}}>{tx.patient}</td>
                <td style={{padding:"12px 16px",fontSize:".88rem",color:T.ink}}>${fmt(tx.amount)}</td>
                <td style={{padding:"12px 16px",fontSize:".82rem",color:T.red}}>
                  {tx.fee>0?`-$${fmt(tx.fee)}`:"$0"}
                </td>
                <td style={{padding:"12px 16px",fontSize:".88rem",color:T.teal,fontWeight:600}}>
                  ${fmt(tx.net)}
                </td>
                <td style={{padding:"12px 16px"}}><StatusBadge status={tx.status}/></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── PROFILE VIEW ─────────────────────────────────────────────
function ProfileView() {
  const [specialist, setSpecialist] = useState({...SPECIALIST});
  const [saved, setSaved] = useState(false);
  const set = (k: string, v: any) => setSpecialist(p=>({...p,[k]:v}));

  const Label = ({children}: any) => (
    <div style={{fontSize:".72rem",fontWeight:700,color:T.inkMid,
      textTransform:"uppercase",letterSpacing:".06em",marginBottom:6}}>{children}</div>
  );
  const Input = ({k, type="text", placeholder=""}: any) => (
    <input type={type} value={(specialist as any)[k]} placeholder={placeholder}
      onChange={e=>set(k,e.target.value)}
      style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,
        borderRadius:8,fontFamily:"'Geist',sans-serif",fontSize:".9rem",color:T.ink,
        background:T.bg,outline:"none",boxSizing:"border-box"}}/>
  );
  const Section = ({title, children}: any) => (
    <div style={{background:T.bgCard,borderRadius:14,border:`1px solid ${T.border}`,
      boxShadow:T.shadow,marginBottom:16,overflow:"hidden"}}>
      <div style={{padding:"14px 20px",borderBottom:`1px solid ${T.border}`}}>
        <h3 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1rem",color:T.ink}}>{title}</h3>
      </div>
      <div style={{padding:"20px"}}>{children}</div>
    </div>
  );

  return (
    <div style={{padding:"28px 32px",fontFamily:"'Geist',sans-serif",maxWidth:680}}>
      <div style={{marginBottom:24}}>
        <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.9rem",color:T.ink,marginBottom:4}}>
          Configuración del perfil
        </h1>
        <p style={{color:T.inkMid,fontSize:".9rem"}}>
          Tu información pública en {" "}
          <span style={{color:T.teal}}>consultorio24.com/dr/{specialist.slug}</span>
        </p>
      </div>

      <Section title="Información personal">
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
          <div><Label>Nombre completo</Label><Input k="name"/></div>
          <div><Label>Especialidad</Label><Input k="specialty"/></div>
        </div>
        <div><Label>URL de tu perfil</Label>
          <div style={{display:"flex",alignItems:"center",gap:0,border:`1.5px solid ${T.border}`,
            borderRadius:8,overflow:"hidden"}}>
            <span style={{padding:"10px 12px",background:"#F0EDE8",color:T.inkMid,
              fontSize:".85rem",borderRight:`1px solid ${T.border}`,whiteSpace:"nowrap"}}>
              consultorio24.com/dr/
            </span>
            <input value={specialist.slug} onChange={e=>set("slug",e.target.value)}
              style={{flex:1,padding:"10px 12px",border:"none",
                fontFamily:"'Geist',sans-serif",fontSize:".9rem",color:T.ink,
                background:"transparent",outline:"none"}}/>
          </div>
        </div>
      </Section>

      <Section title="Precio y comisión">
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:16}}>
          <div>
            <Label>Precio de consulta (MXN)</Label>
            <div style={{display:"flex",alignItems:"center",gap:0,border:`1.5px solid ${T.border}`,
              borderRadius:8,overflow:"hidden"}}>
              <span style={{padding:"10px 12px",background:"#F0EDE8",color:T.inkMid,
                fontSize:".85rem",borderRight:`1px solid ${T.border}`}}>$</span>
              <input type="number" value={specialist.price} onChange={e=>set("price",+e.target.value)}
                style={{flex:1,padding:"10px 12px",border:"none",fontFamily:"'Geist',sans-serif",
                  fontSize:".9rem",color:T.ink,background:"transparent",outline:"none"}}/>
            </div>
          </div>
          <div style={{background:T.tealPale,borderRadius:8,padding:"12px 14px",border:`1px solid ${T.teal}22`}}>
            <div style={{fontSize:".72rem",fontWeight:700,color:T.teal,
              textTransform:"uppercase",letterSpacing:".06em",marginBottom:6}}>Tu comisión actual</div>
            <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.4rem",color:T.teal}}>
              {specialist.consultationsThisMonth>=20?"4.3%":"5%"}
            </div>
            <div style={{fontSize:".72rem",color:T.teal,opacity:.7,marginTop:2}}>
              {specialist.consultationsThisMonth} consultas este mes
            </div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10,background:"#FAFAF8",
          borderRadius:8,padding:"12px 14px",border:`1px solid ${T.border}`}}>
          <input type="checkbox" id="fee-pass" checked={specialist.feePassThrough}
            onChange={e=>set("feePassThrough",e.target.checked)}
            style={{width:16,height:16,cursor:"pointer"}}/>
          <label htmlFor="fee-pass" style={{fontSize:".88rem",color:T.ink,cursor:"pointer"}}>
            Pasar el costo de procesamiento al paciente (+4% tarjeta / +$10 SPEI)
          </label>
        </div>
      </Section>

      <Section title="Visibilidad y disponibilidad">
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          <div>
            <Label>Visibilidad del perfil</Label>
            <select value={specialist.visibility} onChange={e=>set("visibility",e.target.value)}
              style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,
                borderRadius:8,fontFamily:"'Geist',sans-serif",fontSize:".9rem",
                color:T.ink,background:T.bg,outline:"none"}}>
              <option value="PUBLIC">Público — aparece en directorio</option>
              <option value="UNLISTED">Solo con link directo</option>
              <option value="PRIVATE_EXPIRING">Link privado con expiración</option>
            </select>
          </div>
          <div>
            <Label>Estado de disponibilidad</Label>
            <select value={specialist.availability} onChange={e=>set("availability",e.target.value)}
              style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,
                borderRadius:8,fontFamily:"'Geist',sans-serif",fontSize:".9rem",
                color:T.ink,background:T.bg,outline:"none"}}>
              <option value="ACTIVE">✅ Activo — acepto reservas</option>
              <option value="PAUSED_BY_DOCTOR">⏸ Pausado temporalmente</option>
            </select>
          </div>
        </div>
      </Section>

      <Section title="Conexiones">
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {[
            { name:"Stripe Connect", desc:"Recibir pagos automáticos", connected:specialist.stripeConnected, icon:"💳" },
            { name:"Cal.com", desc:"Agenda y disponibilidad", connected:false, icon:"📅" },
            { name:"Daily.co", desc:"Videollamadas embebidas", connected:false, icon:"📹" },
          ].map((s,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
              padding:"12px 14px",background:"#FAFAF8",borderRadius:8,border:`1px solid ${T.border}`}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontSize:"1.2rem"}}>{s.icon}</span>
                <div>
                  <div style={{fontWeight:600,color:T.ink,fontSize:".88rem"}}>{s.name}</div>
                  <div style={{color:T.inkLight,fontSize:".75rem"}}>{s.desc}</div>
                </div>
              </div>
              {s.connected
                ? <span style={{background:T.greenPale,color:T.green,fontSize:".72rem",
                    fontWeight:700,padding:"3px 10px",borderRadius:50}}>✓ Conectado</span>
                : <button style={{background:T.teal,color:"#fff",border:"none",padding:"6px 14px",
                    borderRadius:7,fontSize:".78rem",fontWeight:600,cursor:"pointer",
                    fontFamily:"'Geist',sans-serif"}}>Conectar</button>
              }
            </div>
          ))}
        </div>
      </Section>

      {/* Save button */}
      <button onClick={()=>{setSaved(true);setTimeout(()=>setSaved(false),2500);}}
        style={{background:T.teal,color:"#fff",border:"none",padding:"12px 28px",
          borderRadius:9,fontWeight:600,fontSize:".95rem",cursor:"pointer",
          fontFamily:"'Geist',sans-serif",boxShadow:`0 4px 14px ${T.teal}44`,
          transition:"all .2s"}}>
        {saved?"✓ Guardado":"Guardar cambios"}
      </button>
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────
export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [activeSection, setActiveSection] = useState("today");

  const sections: Record<string, React.ReactNode> = {
    today:    <TodayView/>,
    calendar: <CalendarView/>,
    earnings: <EarningsView/>,
    profile:  <ProfileView/>,
  };

  if (!loggedIn) return <LoginScreen onLogin={()=>setLoggedIn(true)}/>;

  return (
    <div style={{height:"100vh",display:"flex",fontFamily:"'Geist',sans-serif",
      background:T.bg,overflow:"hidden"}}>
      <style>{FONT}</style>
      <Sidebar active={activeSection} setActive={setActiveSection} specialist={SPECIALIST}/>
      <main style={{flex:1,overflowY:"auto"}}>
        {sections[activeSection]}
      </main>
    </div>
  );
}

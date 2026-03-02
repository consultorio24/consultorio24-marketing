import { useState } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&display=swap');`;

const T = {
  bg:        "#0E1117",
  bgCard:    "#161B25",
  bgCard2:   "#1C2333",
  ink:       "#F0EEE9",
  inkMid:    "#8B9099",
  inkLight:  "#4A5260",
  teal:      "#0A7B6C",
  tealLight: "#12A08E",
  tealPale:  "rgba(10,123,108,.15)",
  gold:      "#C4963A",
  goldPale:  "rgba(196,150,58,.15)",
  red:       "#D94F3D",
  redPale:   "rgba(217,79,61,.15)",
  green:     "#3D9970",
  greenPale: "rgba(61,153,112,.15)",
  border:    "rgba(255,255,255,.07)",
  borderMid: "rgba(255,255,255,.12)",
  shadow:    "0 1px 3px rgba(0,0,0,.3), 0 4px 16px rgba(0,0,0,.2)",
};

// ─── MOCK DATA ────────────────────────────────────────────────
const APPOINTMENTS = [
  { id:"a001", specialist:"Dra. Sofía Ramírez",  patient:"Carlos Mendoza",   date:"Hoy 09:00",  price:950,  fee:47.50, status:"COMPLETED_AUTO",      payoutEligible:true  },
  { id:"a002", specialist:"Dr. Luis Herrera",     patient:"Ana García",       date:"Hoy 10:30",  price:1200, fee:60,    status:"IN_PROGRESS",          payoutEligible:null  },
  { id:"a003", specialist:"Dra. Carmen Vega",     patient:"Roberto Jiménez",  date:"Hoy 11:00",  price:800,  fee:45,    status:"REQUIRES_REVIEW",      payoutEligible:null  },
  { id:"a004", specialist:"Dr. Marcos Díaz",      patient:"María Torres",     date:"Hoy 14:30",  price:950,  fee:47.50, status:"HOLD",                 payoutEligible:null  },
  { id:"a005", specialist:"Dra. Sofía Ramírez",   patient:"Jorge Salinas",    date:"Ayer 16:00", price:950,  fee:47.50, status:"NO_SHOW_PATIENT",      payoutEligible:true  },
  { id:"a006", specialist:"Dr. Luis Herrera",     patient:"Valeria Herrera",  date:"Ayer 10:00", price:1200, fee:60,    status:"REQUIRES_REVIEW",      payoutEligible:null  },
  { id:"a007", specialist:"Dra. Carmen Vega",     patient:"Diego Paredes",    date:"Ayer 09:30", price:800,  fee:45,    status:"NO_SHOW_DOCTOR",       payoutEligible:false },
  { id:"a008", specialist:"Dr. Marcos Díaz",      patient:"Carla Muñoz",      date:"Lun 15:00",  price:950,  fee:47.50, status:"COMPLETED_AUTO",       payoutEligible:true  },
  { id:"a009", specialist:"Dra. Sofía Ramírez",   patient:"Miguel Ángel R.",  date:"Lun 11:30",  price:950,  fee:47.50, status:"CANCELLED_BY_PATIENT", payoutEligible:false },
  { id:"a010", specialist:"Dr. Luis Herrera",     patient:"Lucía Sánchez",    date:"Lun 09:00",  price:1200, fee:60,    status:"REFUNDED",             payoutEligible:false },
];

const SPECIALISTS = [
  { id:"s1", name:"Dra. Sofía Ramírez Vega",  specialty:"Psicología Clínica",   price:950,  consultations:18, kyc:"VERIFIED",   availability:"ACTIVE",           stripe:true,  thisMonth:17100 },
  { id:"s2", name:"Dr. Luis Herrera Campos",   specialty:"Medicina General",     price:1200, consultations:24, kyc:"VERIFIED",   availability:"ACTIVE",           stripe:true,  thisMonth:28800 },
  { id:"s3", name:"Dra. Carmen Vega Torres",   specialty:"Nutriología Clínica",  price:800,  consultations:9,  kyc:"IN_REVIEW",  availability:"PAUSED_BY_SYSTEM", stripe:false, thisMonth:7200  },
  { id:"s4", name:"Dr. Marcos Díaz Fuentes",   specialty:"Dermatología",         price:1500, consultations:31, kyc:"VERIFIED",   availability:"ACTIVE",           stripe:true,  thisMonth:46500 },
  { id:"s5", name:"Lic. Patricia Mora",        specialty:"Psicología Infantil",  price:900,  consultations:0,  kyc:"PENDING",    availability:"PAUSED_BY_SYSTEM", stripe:false, thisMonth:0     },
];

const AUDIT = [
  { id:"e1", time:"Hoy 10:31",  type:"STATE_TRANSITION",       appt:"a002", from:"PAID",                to:"IN_PROGRESS",     by:"webhook_daily"  },
  { id:"e2", time:"Hoy 10:15",  type:"STRIPE_CARD_PAID",        appt:"a002", from:"HOLD",                to:"PAID",            by:"webhook_stripe" },
  { id:"e3", time:"Hoy 09:00",  type:"AUTO_EVALUATION_RUN",    appt:"a001", from:"IN_PROGRESS",         to:"COMPLETED_AUTO",  by:"system"         },
  { id:"e4", time:"Ayer 17:30", type:"AUTO_EVALUATION_RUN",    appt:"a003", from:"IN_PROGRESS",         to:"REQUIRES_REVIEW", by:"system"         },
  { id:"e5", time:"Ayer 17:00", type:"AUTO_EVALUATION_RUN",    appt:"a007", from:"IN_PROGRESS",         to:"NO_SHOW_DOCTOR",  by:"system"         },
  { id:"e6", time:"Ayer 10:45", type:"STRIPE_REFUND_SUCCEEDED", appt:"a010", from:"CANCELLED_BY_PATIENT",to:"REFUNDED",        by:"webhook_stripe" },
];

// ─── STATUS CONFIG ────────────────────────────────────────────
const SC: Record<string,{label:string;color:string;bg:string}> = {
  HOLD:                  { label:"Hold",                  color:T.gold,      bg:T.goldPale  },
  PAID:                  { label:"Pagada",                color:T.tealLight, bg:T.tealPale  },
  IN_PROGRESS:           { label:"En curso",              color:T.green,     bg:T.greenPale },
  COMPLETED_AUTO:        { label:"Completada",            color:T.inkMid,    bg:"rgba(255,255,255,.06)" },
  COMPLETED_MANUAL:      { label:"Completada manual",     color:T.tealLight, bg:T.tealPale  },
  NO_SHOW_PATIENT:       { label:"No-show paciente",      color:T.gold,      bg:T.goldPale  },
  NO_SHOW_DOCTOR:        { label:"No-show doctor",        color:T.red,       bg:T.redPale   },
  REQUIRES_REVIEW:       { label:"⚠️ Requiere revisión",  color:T.red,       bg:T.redPale   },
  CANCELLED_BY_PATIENT:  { label:"Cancelada",             color:T.inkLight,  bg:"rgba(255,255,255,.05)" },
  REFUNDED:              { label:"Reembolsado",           color:T.inkLight,  bg:"rgba(255,255,255,.05)" },
  EXPIRED:               { label:"Expirada",              color:T.inkLight,  bg:"rgba(255,255,255,.05)" },
};

const KYC_CFG: Record<string,{label:string;color:string}> = {
  VERIFIED:  { label:"✓ Verificado", color:T.green   },
  IN_REVIEW: { label:"En revisión",  color:T.gold    },
  PENDING:   { label:"Pendiente",    color:T.inkMid  },
  REJECTED:  { label:"Rechazado",    color:T.red     },
};

function Badge({ status }: { status: string }) {
  const c = SC[status] || SC["EXPIRED"];
  return (
    <span style={{background:c.bg,color:c.color,fontSize:".7rem",fontWeight:700,
      padding:"3px 9px",borderRadius:50,whiteSpace:"nowrap",letterSpacing:".02em"}}>
      {c.label}
    </span>
  );
}

function fmt(n: number) {
  return n.toLocaleString("es-MX", { minimumFractionDigits:2, maximumFractionDigits:2 });
}

function Card({ children, style={} }: any) {
  return (
    <div style={{background:T.bgCard,borderRadius:12,border:`1px solid ${T.border}`,
      padding:"18px 20px",boxShadow:T.shadow,...style}}>
      {children}
    </div>
  );
}

function SectionHeader({ title, sub }: any) {
  return (
    <div style={{marginBottom:22}}>
      <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.6rem",color:T.ink,marginBottom:4}}>{title}</h2>
      {sub && <p style={{color:T.inkMid,fontSize:".85rem"}}>{sub}</p>}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────
const NAV = [
  { id:"overview",     icon:"◉",  label:"Overview"         },
  { id:"appointments", icon:"📋", label:"Citas",  alert:2  },
  { id:"specialists",  icon:"👥", label:"Especialistas"    },
  { id:"payouts",      icon:"💸", label:"Payouts"          },
  { id:"audit",        icon:"📜", label:"Audit log"        },
];

function Sidebar({ active, setActive }: any) {
  return (
    <div style={{width:210,background:T.bg,borderRight:`1px solid ${T.border}`,
      display:"flex",flexDirection:"column",height:"100%",flexShrink:0}}>
      <div style={{padding:"20px 18px 14px",borderBottom:`1px solid ${T.border}`}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:8}}>
          <div style={{width:28,height:28,background:T.teal,borderRadius:6,display:"flex",
            alignItems:"center",justifyContent:"center"}}>
            <svg viewBox="0 0 24 24" style={{width:14,height:14,fill:"white"}}>
              <rect x="11" y="6" width="2" height="12"/><rect x="6" y="11" width="12" height="2"/>
            </svg>
          </div>
          <span style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1rem"}}>
            Consultorio24
          </span>
        </div>
        <span style={{fontSize:".62rem",color:T.inkLight,background:"rgba(255,255,255,.06)",
          padding:"2px 8px",borderRadius:50,letterSpacing:".07em",textTransform:"uppercase"}}>
          Admin Panel
        </span>
      </div>
      <nav style={{padding:"10px 8px",flex:1}}>
        {NAV.map(n=>(
          <button key={n.id} onClick={()=>setActive(n.id)}
            style={{display:"flex",alignItems:"center",gap:9,width:"100%",textAlign:"left",
              padding:"9px 12px",borderRadius:7,border:"none",cursor:"pointer",
              fontFamily:"'Geist',sans-serif",fontSize:".83rem",marginBottom:2,transition:"all .12s",
              background:active===n.id?"rgba(10,123,108,.2)":"transparent",
              color:active===n.id?T.ink:T.inkMid,fontWeight:active===n.id?600:400}}>
            <span style={{opacity:.7,width:16,textAlign:"center"}}>{n.icon}</span>
            <span style={{flex:1}}>{n.label}</span>
            {n.alert && (
              <span style={{background:T.red,color:"#fff",fontSize:".6rem",fontWeight:800,
                padding:"1px 6px",borderRadius:50}}>
                {n.alert}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div style={{padding:"12px 18px",borderTop:`1px solid ${T.border}`}}>
        <div style={{fontSize:".68rem",color:T.inkLight}}>admin@consultorio24.com</div>
        <div style={{fontSize:".65rem",color:T.inkLight,opacity:.5,marginTop:2}}>Super admin</div>
      </div>
    </div>
  );
}

// ─── OVERVIEW ─────────────────────────────────────────────────
function Overview() {
  return (
    <div style={{padding:"28px"}}>
      <SectionHeader title="Overview" sub="Plataforma Consultorio24 — hoy"/>

      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        {[
          { label:"Comisiones hoy",         value:"$4,850",  sub:"MXN ingresados",      icon:"💰", color:T.tealLight },
          { label:"Payouts pendientes",     value:"$28,340", sub:"próximo viernes",      icon:"💸", color:T.gold      },
          { label:"Requieren revisión",     value:"2",       sub:"citas bloqueadas",     icon:"⚠️", color:T.red       },
          { label:"Especialistas activos",  value:"3",       sub:"de 5 registrados",     icon:"👥", color:T.inkMid    },
          { label:"Consultas hoy",          value:"8",       sub:"en plataforma",        icon:"📅", color:T.inkMid    },
          { label:"Consultas este mes",     value:"82",      sub:"+14% vs mes anterior", icon:"📈", color:T.green     },
        ].map((s,i)=>(
          <Card key={i} style={{padding:"16px 18px"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
              <span style={{fontSize:"1.2rem"}}>{s.icon}</span>
              <span style={{fontSize:".7rem",color:T.inkLight}}>{s.sub}</span>
            </div>
            <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.7rem",
              color:s.color,lineHeight:1,marginBottom:4}}>{s.value}</div>
            <div style={{fontSize:".75rem",color:T.inkMid}}>{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Alert */}
      <div style={{background:T.redPale,border:`1px solid rgba(217,79,61,.25)`,
        borderRadius:10,padding:"14px 18px",marginBottom:20,
        display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <span style={{fontSize:"1.2rem"}}>⚠️</span>
          <div>
            <div style={{fontWeight:600,color:T.red,fontSize:".88rem"}}>
              2 citas requieren revisión manual
            </div>
            <div style={{color:"rgba(217,79,61,.7)",fontSize:".78rem",marginTop:1}}>
              Payout congelado hasta que un admin resuelva
            </div>
          </div>
        </div>
        <button style={{background:T.red,color:"#fff",border:"none",padding:"7px 16px",
          borderRadius:7,fontWeight:600,fontSize:".8rem",cursor:"pointer",
          fontFamily:"'Geist',sans-serif"}}>
          Revisar ahora
        </button>
      </div>

      {/* Recent events */}
      <Card style={{padding:0,overflow:"hidden"}}>
        <div style={{padding:"14px 18px",borderBottom:`1px solid ${T.border}`}}>
          <h3 style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1rem"}}>
            Actividad reciente
          </h3>
        </div>
        {AUDIT.slice(0,5).map((e,i)=>(
          <div key={e.id} style={{padding:"11px 18px",
            borderBottom:i<4?`1px solid ${T.border}`:undefined,
            display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:7,height:7,borderRadius:"50%",flexShrink:0,
              background:e.to==="REQUIRES_REVIEW"||e.to==="NO_SHOW_DOCTOR"?T.red
                :e.to==="COMPLETED_AUTO"||e.to==="IN_PROGRESS"?T.green:T.tealLight}}/>
            <span style={{color:T.inkLight,fontSize:".72rem",minWidth:80,fontFamily:"monospace"}}>{e.time}</span>
            <span style={{color:T.inkMid,fontSize:".78rem",flex:1}}>
              <span style={{color:T.ink,fontWeight:500}}>#{e.appt}</span>
              {" "}· {e.type.replace(/_/g," ").toLowerCase()}
            </span>
            <Badge status={e.to}/>
            <span style={{color:T.inkLight,fontSize:".7rem",fontFamily:"monospace"}}>{e.by}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── APPOINTMENTS ─────────────────────────────────────────────
function AppointmentsView() {
  const [filter, setFilter]     = useState("all");
  const [selected, setSelected] = useState<any>(null);
  const [note, setNote]         = useState("");
  const [resolved, setResolved] = useState<Record<string,string>>({});

  const FILTERS = [
    { id:"all",             label:"Todas"           },
    { id:"REQUIRES_REVIEW", label:"⚠️ En revisión"  },
    { id:"IN_PROGRESS",     label:"En curso"        },
    { id:"COMPLETED_AUTO",  label:"Completadas"     },
    { id:"NO_SHOW_DOCTOR",  label:"No-show doctor"  },
  ];

  const list = filter==="all" ? APPOINTMENTS : APPOINTMENTS.filter(a=>a.status===filter);

  function override(action: string) {
    if (!note.trim()) return;
    setResolved(p=>({...p,[selected.id]:action}));
    setSelected(null);
    setNote("");
  }

  return (
    <div style={{padding:"28px",fontFamily:"'Geist',sans-serif"}}>
      <SectionHeader title="Citas" sub="Gestión y overrides del diagrama de estados V1"/>

      <div style={{display:"flex",gap:7,marginBottom:18,flexWrap:"wrap"}}>
        {FILTERS.map(f=>(
          <button key={f.id} onClick={()=>setFilter(f.id)}
            style={{padding:"6px 14px",borderRadius:50,border:"none",cursor:"pointer",
              fontFamily:"'Geist',sans-serif",fontSize:".78rem",fontWeight:600,transition:"all .12s",
              background:filter===f.id?T.teal:"rgba(255,255,255,.05)",
              color:filter===f.id?"#fff":T.inkMid}}>
            {f.label}
            {f.id==="REQUIRES_REVIEW" && (
              <span style={{marginLeft:5,background:T.red,color:"#fff",
                fontSize:".6rem",padding:"1px 5px",borderRadius:50}}>
                {APPOINTMENTS.filter(a=>a.status==="REQUIRES_REVIEW").length}
              </span>
            )}
          </button>
        ))}
      </div>

      <Card style={{padding:0,overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"rgba(255,255,255,.03)"}}>
              {["ID","Especialista","Paciente","Fecha","Monto","Estado","Payout",""].map(h=>(
                <th key={h} style={{padding:"10px 14px",textAlign:"left",fontSize:".67rem",
                  fontWeight:700,color:T.inkLight,textTransform:"uppercase",letterSpacing:".07em",
                  borderBottom:`1px solid ${T.border}`}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((a,i)=>{
              const overrideStatus = resolved[a.id];
              const displayStatus  = overrideStatus || a.status;
              return (
                <tr key={a.id}
                  onClick={()=>setSelected(a)}
                  style={{borderBottom:i<list.length-1?`1px solid ${T.border}`:undefined,
                    background:a.status==="REQUIRES_REVIEW"&&!overrideStatus
                      ?"rgba(217,79,61,.04)":undefined,
                    cursor:"pointer"}}>
                  <td style={{padding:"11px 14px",fontFamily:"monospace",fontSize:".75rem",color:T.inkLight}}>#{a.id}</td>
                  <td style={{padding:"11px 14px",fontSize:".82rem",color:T.ink,fontWeight:500}}>{a.specialist}</td>
                  <td style={{padding:"11px 14px",fontSize:".82rem",color:T.inkMid}}>{a.patient}</td>
                  <td style={{padding:"11px 14px",fontSize:".78rem",color:T.inkLight}}>{a.date}</td>
                  <td style={{padding:"11px 14px",fontSize:".82rem",color:T.ink}}>${a.price}</td>
                  <td style={{padding:"11px 14px"}}><Badge status={displayStatus}/></td>
                  <td style={{padding:"11px 14px"}}>
                    {a.payoutEligible===true
                      ? <span style={{color:T.green,  fontSize:".75rem",fontWeight:600}}>✓ Elegible</span>
                      : a.payoutEligible===false
                        ? <span style={{color:T.red,  fontSize:".75rem"}}>✗ No</span>
                        : <span style={{color:T.inkLight,fontSize:".75rem"}}>—</span>}
                  </td>
                  <td style={{padding:"11px 14px"}}>
                    {a.status==="REQUIRES_REVIEW"&&!overrideStatus
                      && <span style={{color:T.red,fontSize:".72rem",fontWeight:600}}>Revisar →</span>}
                    {overrideStatus
                      && <span style={{color:T.green,fontSize:".72rem",fontWeight:600}}>✓ Resuelto</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Detail drawer */}
      {selected && (
        <div style={{position:"fixed",inset:0,zIndex:100,display:"flex"}}>
          <div style={{flex:1,background:"rgba(0,0,0,.6)"}} onClick={()=>{setSelected(null);setNote("");}}/>
          <div style={{width:460,background:T.bgCard,borderLeft:`1px solid ${T.border}`,
            overflowY:"auto",padding:28,fontFamily:"'Geist',sans-serif"}}>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
              <h3 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.3rem",color:T.ink}}>
                Cita #{selected.id}
              </h3>
              <button onClick={()=>{setSelected(null);setNote("");}}
                style={{background:"rgba(255,255,255,.07)",border:"none",color:T.inkMid,
                  width:28,height:28,borderRadius:"50%",cursor:"pointer",fontSize:"1rem",
                  display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>

            {/* Fields */}
            <div style={{background:"rgba(255,255,255,.03)",borderRadius:9,overflow:"hidden",
              border:`1px solid ${T.border}`,marginBottom:20}}>
              {[
                ["Especialista",  selected.specialist],
                ["Paciente",      selected.patient],
                ["Fecha",         selected.date],
                ["Monto",         `$${selected.price} MXN`],
                ["Comisión C24",  `$${selected.fee} MXN`],
                ["Estado",        <Badge status={resolved[selected.id]||selected.status}/>],
                ["Payout",        selected.payoutEligible===true?"✓ Elegible"
                                  :selected.payoutEligible===false?"✗ No elegible":"Pendiente evaluación"],
              ].map(([k,v]:any,i,arr)=>(
                <div key={i} style={{display:"flex",gap:12,padding:"9px 14px",
                  borderBottom:i<arr.length-1?`1px solid ${T.border}`:undefined}}>
                  <span style={{color:T.inkLight,fontSize:".78rem",minWidth:110}}>{k}</span>
                  <span style={{color:T.ink,fontSize:".82rem",fontWeight:500}}>{v}</span>
                </div>
              ))}
            </div>

            {/* Daily logs */}
            <div style={{marginBottom:20}}>
              <div style={{fontSize:".7rem",fontWeight:700,color:T.inkLight,
                textTransform:"uppercase",letterSpacing:".07em",marginBottom:9}}>
                Logs Daily.co
              </div>
              <div style={{background:"rgba(255,255,255,.03)",borderRadius:8,padding:"12px 14px",
                border:`1px solid ${T.border}`}}>
                {selected.status==="REQUIRES_REVIEW" ? (
                  <div style={{display:"flex",flexDirection:"column",gap:8}}>
                    <div style={{display:"flex",justifyContent:"space-between"}}>
                      <span style={{color:T.inkMid,fontSize:".78rem"}}>👨‍⚕️ Especialista</span>
                      <span style={{color:T.gold,fontSize:".78rem",fontWeight:600}}>2 min 14 seg</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between"}}>
                      <span style={{color:T.inkMid,fontSize:".78rem"}}>🙋 Paciente</span>
                      <span style={{color:T.green,fontSize:".78rem",fontWeight:600}}>18 min 42 seg</span>
                    </div>
                    <div style={{marginTop:4,padding:"7px 10px",background:T.redPale,
                      borderRadius:6,fontSize:".75rem",color:T.red,lineHeight:1.5}}>
                      ⚠️ Especialista estuvo menos de 6 min — umbral no alcanzado. Caso gris.
                    </div>
                  </div>
                ) : selected.status==="COMPLETED_AUTO" ? (
                  <span style={{color:T.green,fontSize:".78rem"}}>✓ Ambos presentes ≥ 6 min. Validada automáticamente.</span>
                ) : selected.status==="NO_SHOW_DOCTOR" ? (
                  <span style={{color:T.red,fontSize:".78rem"}}>Doctor: 0 seg · Paciente: 22 min 10 seg</span>
                ) : (
                  <span style={{color:T.inkLight,fontSize:".78rem"}}>Sin logs disponibles para este estado.</span>
                )}
              </div>
            </div>

            {/* Override — solo REQUIRES_REVIEW no resuelto */}
            {selected.status==="REQUIRES_REVIEW" && !resolved[selected.id] ? (
              <div>
                <div style={{fontSize:".7rem",fontWeight:700,color:T.inkLight,
                  textTransform:"uppercase",letterSpacing:".07em",marginBottom:9}}>
                  Override manual
                </div>
                <textarea rows={3} value={note} onChange={e=>setNote(e.target.value)}
                  placeholder="Escribe las notas del override (requerido)..."
                  style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,
                    borderRadius:8,fontFamily:"'Geist',sans-serif",fontSize:".85rem",
                    color:T.ink,background:"rgba(255,255,255,.05)",outline:"none",
                    resize:"vertical",marginBottom:12,boxSizing:"border-box" as any}}/>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {[
                    { action:"COMPLETED_MANUAL", label:"✓ Marcar COMPLETED_MANUAL → Liberar payout",       bg:T.tealPale, color:T.tealLight },
                    { action:"NO_SHOW_PATIENT",  label:"🙋 No-show paciente → Especialista cobra",         bg:T.goldPale, color:T.gold      },
                    { action:"NO_SHOW_DOCTOR",   label:"👨‍⚕️ No-show doctor → Reembolso automático",        bg:T.redPale,  color:T.red       },
                  ].map(opt=>(
                    <button key={opt.action} onClick={()=>override(opt.action)}
                      disabled={!note.trim()}
                      style={{padding:"11px 14px",borderRadius:8,border:"none",textAlign:"left",
                        background:note.trim()?opt.bg:"rgba(255,255,255,.04)",
                        color:note.trim()?opt.color:T.inkLight,fontWeight:600,
                        cursor:note.trim()?"pointer":"not-allowed",
                        fontFamily:"'Geist',sans-serif",fontSize:".83rem",transition:"all .15s"}}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : resolved[selected.id] ? (
              <div style={{background:T.greenPale,border:`1px solid rgba(61,153,112,.25)`,
                borderRadius:8,padding:"14px",textAlign:"center"}}>
                <div style={{fontSize:".9rem",color:T.green,fontWeight:600,marginBottom:3}}>
                  ✓ Override aplicado
                </div>
                <Badge status={resolved[selected.id]}/>
                <div style={{fontSize:".72rem",color:"rgba(61,153,112,.6)",marginTop:6}}>
                  Registrado en audit log
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SPECIALISTS ──────────────────────────────────────────────
function SpecialistsView() {
  const [search, setSearch]     = useState("");
  const [selected, setSelected] = useState<string|null>(null);

  const list = SPECIALISTS.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.specialty.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{padding:"28px",fontFamily:"'Geist',sans-serif"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
        <SectionHeader title="Especialistas" sub="Directorio y estado de cuentas"/>
        <input value={search} onChange={e=>setSearch(e.target.value)}
          placeholder="Buscar..."
          style={{padding:"8px 12px",border:`1px solid ${T.border}`,borderRadius:8,
            fontFamily:"'Geist',sans-serif",fontSize:".82rem",color:T.ink,
            background:"rgba(255,255,255,.05)",outline:"none",width:200}}/>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {list.map(s=>(
          <Card key={s.id} style={{padding:"16px 18px",cursor:"pointer",transition:"border-color .15s",
            borderColor:selected===s.id?T.teal:T.border}}
            onClick={()=>setSelected(selected===s.id?null:s.id)}>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <div style={{width:38,height:38,borderRadius:"50%",flexShrink:0,
                background:`linear-gradient(135deg,${T.teal},${T.tealDark||"#085C50"})`,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1rem"}}>👤</div>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                  <span style={{fontWeight:600,color:T.ink,fontSize:".9rem"}}>{s.name}</span>
                  <span style={{fontSize:".7rem",fontWeight:700,color:KYC_CFG[s.kyc].color}}>
                    {KYC_CFG[s.kyc].label}
                  </span>
                </div>
                <div style={{color:T.inkMid,fontSize:".78rem"}}>{s.specialty}</div>
              </div>
              <div style={{textAlign:"right",marginRight:12}}>
                <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.1rem",color:T.ink}}>
                  ${s.thisMonth.toLocaleString("es-MX")}
                </div>
                <div style={{color:T.inkLight,fontSize:".7rem"}}>este mes</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end"}}>
                <span style={{fontSize:".7rem",fontWeight:600,padding:"2px 9px",borderRadius:50,
                  background:s.availability==="ACTIVE"?T.greenPale:"rgba(255,255,255,.06)",
                  color:s.availability==="ACTIVE"?T.green:T.inkLight}}>
                  {s.availability==="ACTIVE"?"● Activo":"○ Pausado"}
                </span>
                <span style={{fontSize:".7rem",color:T.inkLight}}>
                  {s.consultations} cons/mes · {s.consultations>=20?"4.3%":"5%"} comisión
                </span>
              </div>
            </div>

            {selected===s.id && (
              <div style={{marginTop:16,paddingTop:16,borderTop:`1px solid ${T.border}`}}>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:12}}>
                  {[
                    { label:"Precio",     value:`$${s.price} MXN`           },
                    { label:"Comisión",   value:s.consultations>=20?"4.3%":"5%" },
                    { label:"Stripe",     value:s.stripe?"✓ Activo":"✗ Pendiente" },
                    { label:"KYC",        value:KYC_CFG[s.kyc].label        },
                  ].map(([l,v]:any,i)=>(
                    <div key={i} style={{background:"rgba(255,255,255,.03)",borderRadius:7,
                      padding:"8px 10px",border:`1px solid ${T.border}`}}>
                      <div style={{fontSize:".65rem",color:T.inkLight,marginBottom:2}}>{l}</div>
                      <div style={{fontSize:".82rem",fontWeight:600,color:T.ink}}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button style={{flex:1,padding:"8px",borderRadius:7,
                    border:`1px solid ${T.border}`,background:"transparent",
                    color:T.inkMid,cursor:"pointer",fontFamily:"'Geist',sans-serif",
                    fontSize:".78rem",fontWeight:600}}>Ver citas</button>
                  <button style={{flex:1,padding:"8px",borderRadius:7,border:"none",
                    background:s.availability==="ACTIVE"?T.redPale:T.greenPale,
                    color:s.availability==="ACTIVE"?T.red:T.green,cursor:"pointer",
                    fontFamily:"'Geist',sans-serif",fontSize:".78rem",fontWeight:600}}>
                    {s.availability==="ACTIVE"?"Pausar cuenta":"Activar cuenta"}
                  </button>
                  {!s.stripe && (
                    <button style={{flex:1,padding:"8px",borderRadius:7,border:"none",
                      background:T.teal,color:"#fff",cursor:"pointer",
                      fontFamily:"'Geist',sans-serif",fontSize:".78rem",fontWeight:600}}>
                      Enviar link Stripe
                    </button>
                  )}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── PAYOUTS ──────────────────────────────────────────────────
function PayoutsView() {
  const rows = SPECIALISTS.filter(s=>s.stripe).map(s=>({
    ...s,
    comision: Math.round(s.thisMonth*(s.consultations>=20?.043:.05)),
    neto:     Math.round(s.thisMonth*(s.consultations>=20?.957:.95)),
  }));

  return (
    <div style={{padding:"28px",fontFamily:"'Geist',sans-serif"}}>
      <SectionHeader title="Pagos & Payouts" sub="Estado de transferencias Stripe Connect"/>

      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:24}}>
        {[
          { label:"Total pendiente", value:"$28,340 MXN", sub:"a 3 especialistas",    color:T.gold      },
          { label:"Próximo payout",  value:"Vie 28 feb",  sub:"automático vía Stripe", color:T.tealLight },
          { label:"Comisiones acum.",value:"$4,850 MXN",  sub:"esta semana",           color:T.ink       },
        ].map((s,i)=>(
          <Card key={i}>
            <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.6rem",
              color:s.color,marginBottom:4}}>{s.value}</div>
            <div style={{fontSize:".8rem",fontWeight:600,color:T.ink,marginBottom:2}}>{s.label}</div>
            <div style={{fontSize:".72rem",color:T.inkLight}}>{s.sub}</div>
          </Card>
        ))}
      </div>

      <Card style={{padding:0,overflow:"hidden"}}>
        <div style={{padding:"14px 18px",borderBottom:`1px solid ${T.border}`}}>
          <h3 style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1rem"}}>
            Cola de payouts — próximo viernes
          </h3>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"rgba(255,255,255,.02)"}}>
              {["Especialista","Consultas","Bruto","Comisión","Neto","Stripe","Estado"].map(h=>(
                <th key={h} style={{padding:"9px 14px",textAlign:"left",fontSize:".67rem",
                  fontWeight:700,color:T.inkLight,textTransform:"uppercase",
                  letterSpacing:".06em",borderBottom:`1px solid ${T.border}`}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s,i)=>(
              <tr key={s.id} style={{borderBottom:i<rows.length-1?`1px solid ${T.border}`:undefined}}>
                <td style={{padding:"11px 14px",fontSize:".82rem",color:T.ink,fontWeight:500}}>{s.name}</td>
                <td style={{padding:"11px 14px",fontSize:".82rem",color:T.inkMid}}>{s.consultations}</td>
                <td style={{padding:"11px 14px",fontSize:".82rem",color:T.ink}}>${s.thisMonth.toLocaleString("es-MX")}</td>
                <td style={{padding:"11px 14px",fontSize:".82rem",color:T.red}}>-${s.comision.toLocaleString("es-MX")}</td>
                <td style={{padding:"11px 14px",fontFamily:"'Instrument Serif',serif",
                  fontSize:"1rem",color:T.tealLight}}>${s.neto.toLocaleString("es-MX")}</td>
                <td style={{padding:"11px 14px"}}>
                  <span style={{color:T.green,fontSize:".72rem",fontWeight:600}}>✓ Activo</span>
                </td>
                <td style={{padding:"11px 14px"}}>
                  <span style={{background:T.greenPale,color:T.green,fontSize:".7rem",
                    fontWeight:700,padding:"3px 9px",borderRadius:50}}>Programado</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div style={{marginTop:14,padding:"10px 14px",background:"rgba(255,255,255,.03)",
        borderRadius:8,border:`1px solid ${T.border}`}}>
        <p style={{fontSize:".78rem",color:T.inkLight,lineHeight:1.6}}>
          💡 Payouts automáticos cada viernes vía <strong>Stripe Connect</strong>.
          Si hay chargeback o cita en <strong>REQUIRES_REVIEW</strong>,
          el payout se congela hasta resolverse.
        </p>
      </div>
    </div>
  );
}

// ─── AUDIT LOG ────────────────────────────────────────────────
function AuditView() {
  const EVENT_COLOR: Record<string,string> = {
    STATE_TRANSITION:       T.tealLight,
    STRIPE_CARD_PAID:       T.green,
    AUTO_EVALUATION_RUN:    T.gold,
    STRIPE_REFUND_SUCCEEDED:T.red,
  };

  return (
    <div style={{padding:"28px",fontFamily:"'Geist',sans-serif"}}>
      <SectionHeader title="Audit log" sub="Registro inmutable — nunca se modifica ni se borra"/>

      <Card style={{padding:0,overflow:"hidden"}}>
        <div style={{padding:"14px 18px",borderBottom:`1px solid ${T.border}`,
          display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <h3 style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1rem"}}>
            Eventos del sistema
          </h3>
          <span style={{fontSize:".7rem",color:T.inkLight,background:"rgba(255,255,255,.05)",
            padding:"3px 10px",borderRadius:50}}>Solo lectura</span>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"rgba(255,255,255,.02)"}}>
              {["Hora","Evento","Cita","Transición","Disparado por"].map(h=>(
                <th key={h} style={{padding:"9px 14px",textAlign:"left",fontSize:".67rem",
                  fontWeight:700,color:T.inkLight,textTransform:"uppercase",
                  letterSpacing:".06em",borderBottom:`1px solid ${T.border}`}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AUDIT.map((e,i)=>(
              <tr key={e.id} style={{borderBottom:i<AUDIT.length-1?`1px solid ${T.border}`:undefined}}>
                <td style={{padding:"10px 14px",fontSize:".75rem",color:T.inkLight,
                  fontFamily:"monospace",whiteSpace:"nowrap"}}>{e.time}</td>
                <td style={{padding:"10px 14px"}}>
                  <span style={{fontSize:".7rem",fontWeight:700,fontFamily:"monospace",
                    color:EVENT_COLOR[e.type]||T.inkMid,
                    background:`${EVENT_COLOR[e.type]||T.inkMid}18`,
                    padding:"2px 8px",borderRadius:4}}>
                    {e.type}
                  </span>
                </td>
                <td style={{padding:"10px 14px",fontFamily:"monospace",
                  fontSize:".75rem",color:T.inkLight}}>#{e.appt}</td>
                <td style={{padding:"10px 14px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <Badge status={e.from}/>
                    <span style={{color:T.inkLight,fontSize:".75rem"}}>→</span>
                    <Badge status={e.to}/>
                  </div>
                </td>
                <td style={{padding:"10px 14px",fontSize:".75rem",
                  color:T.inkMid,fontFamily:"monospace"}}>{e.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────
export default function App() {
  const [section, setSection] = useState("overview");
  const views: Record<string,React.ReactNode> = {
    overview:    <Overview/>,
    appointments:<AppointmentsView/>,
    specialists: <SpecialistsView/>,
    payouts:     <PayoutsView/>,
    audit:       <AuditView/>,
  };
  return (
    <div style={{height:"100vh",display:"flex",background:T.bg,overflow:"hidden"}}>
      <style>{FONT}</style>
      <Sidebar active={section} setActive={setSection}/>
      <main style={{flex:1,overflowY:"auto",background:T.bgCard2}}>
        {views[section]}
      </main>
    </div>
  );
}

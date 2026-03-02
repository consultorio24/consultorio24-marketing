import { useState, useEffect } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&display=swap');`;

const T = {
  bg:       "#F5F3EE",
  bgCard:   "#FFFFFF",
  ink:      "#141210",
  inkMid:   "#6B6560",
  inkLight: "#B5B0AA",
  teal:     "#0A7B6C",
  tealPale: "#EAF4F2",
  tealDark: "#085C50",
  gold:     "#C4963A",
  goldPale: "#FBF4E8",
  red:      "#D94F3D",
  border:   "#E8E4DC",
  shadow:   "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)",
  shadowMd: "0 8px 32px rgba(0,0,0,0.10)",
};

// ─── MOCK DATA ────────────────────────────────────────────────
const SPECIALIST = {
  name:       "Dra. Sofía Ramírez Vega",
  specialty:  "Psicología Clínica",
  slug:       "sofia-ramirez",
  bio:        "Especialista en terapia cognitivo-conductual con 8 años de experiencia. Atiendo adultos con ansiedad, depresión y manejo del estrés.",
  price:      950,
  duration:   50,
  photo:      null,
  verified:   true,
  feePassThrough: false,
  bookingFields: [
    { name:"tipo_paciente", label:"¿Eres paciente nuevo o recurrente?", type:"select",
      required:true, options:["Paciente nuevo","Paciente recurrente"] },
    { name:"motivo", label:"Motivo de consulta (breve descripción)", type:"textarea", required:true },
    { name:"como_encontraste", label:"¿Cómo nos encontraste?", type:"select",
      required:false, options:["Google","Recomendación","Redes sociales","Otro"] },
  ],
};

// Generar días y slots disponibles
function generateSlots() {
  const days: { date: Date; slots: string[] }[] = [];
  const now = new Date();
  for (let d = 1; d <= 14; d++) {
    const date = new Date(now);
    date.setDate(now.getDate() + d);
    const dow = date.getDay();
    if (dow === 0 || dow === 6) continue; // sin fines de semana
    const allSlots = ["09:00","09:50","10:40","11:30","12:20","14:00","14:50","15:40","16:30","17:20"];
    // Simular algunos slots ocupados
    const available = allSlots.filter(() => Math.random() > 0.35);
    if (available.length > 0) days.push({ date, slots: available });
  }
  return days;
}

const DAYS = generateSlots();

function fmtDate(d: Date) {
  return d.toLocaleDateString("es-MX", { weekday:"short", day:"numeric", month:"short" });
}
function fmtDateLong(d: Date) {
  return d.toLocaleDateString("es-MX", { weekday:"long", day:"numeric", month:"long", year:"numeric" });
}
function fmtDay(d: Date) {
  return d.toLocaleDateString("es-MX", { weekday:"short" }).replace(".","");
}
function fmtDayNum(d: Date) { return d.getDate(); }
function fmtMonth(d: Date) {
  return d.toLocaleDateString("es-MX", { month:"short" }).replace(".","");
}

// ─── SHARED UI ────────────────────────────────────────────────
function Btn({ children, onClick, disabled = false, variant = "primary", style = {} }: any) {
  const base: React.CSSProperties = {
    border:"none", borderRadius:9, padding:"12px 24px",
    fontFamily:"'Geist',sans-serif", fontWeight:600, fontSize:".92rem",
    cursor:disabled?"not-allowed":"pointer", transition:"all .18s",
    display:"inline-flex", alignItems:"center", gap:8, opacity:disabled?.5:1,
  };
  const variants: Record<string,React.CSSProperties> = {
    primary:   { background:T.teal, color:"#fff", boxShadow:`0 4px 14px ${T.teal}44` },
    secondary: { background:"transparent", color:T.inkMid, border:`1.5px solid ${T.border}` },
    ghost:     { background:"transparent", color:T.teal, padding:"8px 0" },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      style={{...base,...variants[variant],...style}}>{children}</button>
  );
}

function StepDot({ n, active, done }: { n:number; active:boolean; done:boolean }) {
  return (
    <div style={{width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",
      justifyContent:"center",fontSize:".75rem",fontWeight:700,flexShrink:0,transition:"all .2s",
      background:done?T.teal:active?T.teal:"transparent",
      color:done||active?"#fff":T.inkLight,
      border:done||active?`2px solid ${T.teal}`:`2px solid ${T.border}`}}>
      {done ? "✓" : n}
    </div>
  );
}

// ─── STEP INDICATOR ──────────────────────────────────────────
function StepBar({ step }: { step: number }) {
  const steps = ["Horario","Tus datos","Pago","Confirmación"];
  return (
    <div style={{display:"flex",alignItems:"center",gap:0,marginBottom:32}}>
      {steps.map((s,i)=>(
        <div key={i} style={{display:"flex",alignItems:"center",flex:i<steps.length-1?1:undefined}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <StepDot n={i+1} active={step===i+1} done={step>i+1}/>
            <span style={{fontSize:".82rem",fontWeight:step===i+1?600:400,
              color:step===i+1?T.ink:step>i+1?T.teal:T.inkLight,
              whiteSpace:"nowrap"}}>
              {s}
            </span>
          </div>
          {i < steps.length-1 && (
            <div style={{flex:1,height:1,background:step>i+1?T.teal:T.border,
              margin:"0 12px",minWidth:20,transition:"background .3s"}}/>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── SPECIALIST HEADER ────────────────────────────────────────
function SpecialistCard({ compact = false }: { compact?: boolean }) {
  return (
    <div style={{display:"flex",alignItems:compact?"center":"flex-start",
      gap:compact?12:16,marginBottom:compact?0:28}}>
      <div style={{width:compact?44:64,height:compact?44:64,
        background:`linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
        borderRadius:"50%",display:"flex",alignItems:"center",
        justifyContent:"center",fontSize:compact?"1.3rem":"2rem",flexShrink:0}}>
        👩‍⚕️
      </div>
      <div>
        <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:compact?2:4}}>
          <span style={{fontFamily:"'Instrument Serif',serif",
            fontSize:compact?"1rem":"1.3rem",color:T.ink,fontWeight:400}}>
            {SPECIALIST.name}
          </span>
          {SPECIALIST.verified && (
            <span style={{background:T.tealPale,color:T.teal,fontSize:".65rem",
              fontWeight:700,padding:"2px 7px",borderRadius:50}}>✓ Verificada</span>
          )}
        </div>
        <div style={{color:T.inkMid,fontSize:compact?".78rem":".88rem"}}>{SPECIALIST.specialty}</div>
        {!compact && (
          <div style={{color:T.inkMid,fontSize:".82rem",marginTop:6,lineHeight:1.6,maxWidth:480}}>
            {SPECIALIST.bio}
          </div>
        )}
      </div>
      {!compact && (
        <div style={{marginLeft:"auto",textAlign:"right",flexShrink:0}}>
          <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.6rem",color:T.ink}}>
            ${SPECIALIST.price.toLocaleString("es-MX")}
          </div>
          <div style={{color:T.inkLight,fontSize:".75rem"}}>MXN / {SPECIALIST.duration} min</div>
        </div>
      )}
    </div>
  );
}

// ─── STEP 1: SELECT SLOT ─────────────────────────────────────
function StepSelectSlot({ onNext }: { onNext:(day:any,slot:string)=>void }) {
  const [selectedDay, setSelectedDay]   = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<string|null>(null);

  const day = DAYS[selectedDay];

  return (
    <div>
      <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.5rem",color:T.ink,
        marginBottom:4}}>Elige fecha y hora</h2>
      <p style={{color:T.inkMid,fontSize:".88rem",marginBottom:24}}>
        Horarios disponibles — zona horaria Ciudad de México (CDT)
      </p>

      {/* Day selector */}
      <div style={{display:"flex",gap:8,marginBottom:24,overflowX:"auto",paddingBottom:4}}>
        {DAYS.map((d,i)=>(
          <button key={i} onClick={()=>{setSelectedDay(i);setSelectedSlot(null);}}
            style={{display:"flex",flexDirection:"column",alignItems:"center",
              padding:"10px 14px",borderRadius:10,border:"none",cursor:"pointer",
              fontFamily:"'Geist',sans-serif",transition:"all .15s",flexShrink:0,
              background:selectedDay===i?T.teal:"#fff",
              boxShadow:selectedDay===i?`0 4px 12px ${T.teal}44`:T.shadow,
              outline:selectedDay===i?`2px solid ${T.teal}`:`1px solid ${T.border}`}}>
            <span style={{fontSize:".68rem",fontWeight:600,textTransform:"uppercase",
              letterSpacing:".06em",marginBottom:3,
              color:selectedDay===i?"rgba(255,255,255,.7)":T.inkLight}}>
              {fmtDay(d.date)}
            </span>
            <span style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.4rem",lineHeight:1,
              color:selectedDay===i?"#fff":T.ink}}>
              {fmtDayNum(d.date)}
            </span>
            <span style={{fontSize:".68rem",marginTop:2,
              color:selectedDay===i?"rgba(255,255,255,.7)":T.inkLight}}>
              {fmtMonth(d.date)}
            </span>
          </button>
        ))}
      </div>

      {/* Slots */}
      <div style={{marginBottom:28}}>
        <p style={{fontSize:".78rem",fontWeight:600,color:T.inkMid,
          textTransform:"uppercase",letterSpacing:".06em",marginBottom:12}}>
          {fmtDateLong(day.date)} — {day.slots.length} horarios disponibles
        </p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
          {day.slots.map(slot=>(
            <button key={slot} onClick={()=>setSelectedSlot(slot)}
              style={{padding:"10px 8px",borderRadius:8,border:"none",cursor:"pointer",
                fontFamily:"'Geist',sans-serif",fontSize:".88rem",fontWeight:500,
                transition:"all .15s",
                background:selectedSlot===slot?T.teal:T.bgCard,
                color:selectedSlot===slot?"#fff":T.ink,
                boxShadow:selectedSlot===slot?`0 4px 12px ${T.teal}44`:T.shadow,
                outline:selectedSlot===slot?`2px solid ${T.teal}`:`1px solid ${T.border}`}}>
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* Duration info */}
      <div style={{display:"flex",alignItems:"center",gap:8,background:T.tealPale,
        borderRadius:9,padding:"10px 14px",marginBottom:24,border:`1px solid ${T.teal}22`}}>
        <span>⏱</span>
        <span style={{fontSize:".82rem",color:T.teal}}>
          Duración: <strong>{SPECIALIST.duration} minutos</strong>. Precio total:{" "}
          <strong>${SPECIALIST.price.toLocaleString("es-MX")} MXN</strong>
        </span>
      </div>

      <Btn disabled={!selectedSlot}
        onClick={()=>selectedSlot&&onNext(day,selectedSlot)}
        style={{width:"100%",justifyContent:"center",padding:"13px"}}>
        Continuar → Mis datos
      </Btn>
    </div>
  );
}

// ─── STEP 2: PATIENT FORM ─────────────────────────────────────
function StepPatientForm({ day, slot, onNext, onBack }: any) {
  const [form, setForm] = useState<Record<string,string>>({
    nombre:"", apellidos:"", email:"", whatsapp:"",
    tipo_paciente:"", motivo:"", como_encontraste:"",
    archivo_nombre:"",
  });
  const [fileSelected, setFileSelected] = useState<string|null>(null);
  const set = (k:string,v:string)=>setForm(p=>({...p,[k]:v}));

  const canContinue = form.nombre && form.apellidos && form.email.includes("@")
    && form.tipo_paciente && form.motivo;

  const inputStyle: React.CSSProperties = {
    width:"100%", padding:"10px 12px", border:`1.5px solid ${T.border}`,
    borderRadius:8, fontFamily:"'Geist',sans-serif", fontSize:".9rem",
    color:T.ink, background:T.bg, outline:"none", boxSizing:"border-box" as any,
  };
  const Label = ({children, req=false}: any) => (
    <div style={{fontSize:".75rem",fontWeight:600,color:T.inkMid,
      textTransform:"uppercase",letterSpacing:".05em",marginBottom:5}}>
      {children}{req&&<span style={{color:T.red}}> *</span>}
    </div>
  );

  return (
    <div>
      <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.5rem",color:T.ink,marginBottom:4}}>
        Tus datos
      </h2>
      <p style={{color:T.inkMid,fontSize:".88rem",marginBottom:24}}>
        Esta información es visible únicamente para la especialista.
      </p>

      {/* Resumen de cita */}
      <div style={{background:T.tealPale,border:`1px solid ${T.teal}22`,borderRadius:10,
        padding:"12px 16px",marginBottom:24,display:"flex",gap:16,alignItems:"center"}}>
        <span style={{fontSize:"1.3rem"}}>📅</span>
        <div>
          <div style={{fontWeight:600,color:T.ink,fontSize:".88rem"}}>
            {fmtDateLong(day.date)} a las {slot}
          </div>
          <div style={{color:T.inkMid,fontSize:".78rem"}}>
            {SPECIALIST.duration} min · ${SPECIALIST.price.toLocaleString("es-MX")} MXN
          </div>
        </div>
      </div>

      {/* Nombre */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
        <div><Label req>Nombre</Label><input style={inputStyle} placeholder="Nombre"
          value={form.nombre} onChange={e=>set("nombre",e.target.value)}/></div>
        <div><Label req>Apellidos</Label><input style={inputStyle} placeholder="Apellidos"
          value={form.apellidos} onChange={e=>set("apellidos",e.target.value)}/></div>
      </div>

      {/* Email y whatsapp */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
        <div><Label req>Correo electrónico</Label>
          <input type="email" style={inputStyle} placeholder="tu@email.com"
            value={form.email} onChange={e=>set("email",e.target.value)}/></div>
        <div><Label>WhatsApp (opcional)</Label>
          <input style={inputStyle} placeholder="+52 55 1234 5678"
            value={form.whatsapp} onChange={e=>set("whatsapp",e.target.value)}/></div>
      </div>

      {/* Custom booking fields */}
      {SPECIALIST.bookingFields.map(field=>(
        <div key={field.name} style={{marginBottom:14}}>
          <Label req={field.required}>{field.label}</Label>
          {field.type==="select" ? (
            <select value={form[field.name]||""} onChange={e=>set(field.name,e.target.value)}
              style={{...inputStyle,cursor:"pointer"}}>
              <option value="">Selecciona una opción...</option>
              {field.options?.map(o=><option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <textarea rows={3} style={{...inputStyle,resize:"vertical"}}
              placeholder="Escribe aquí..."
              value={form[field.name]||""} onChange={e=>set(field.name,e.target.value)}/>
          )}
        </div>
      ))}

      {/* File upload */}
      <div style={{marginBottom:24}}>
        <Label>Archivos adjuntos (opcional)</Label>
        <div style={{border:`1.5px dashed ${T.border}`,borderRadius:8,padding:"16px",
          textAlign:"center",background:"#FAFAF8",cursor:"pointer"}}
          onClick={()=>setFileSelected("resultados_laboratorio.pdf")}>
          {fileSelected ? (
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              <span style={{fontSize:"1.2rem"}}>📄</span>
              <span style={{color:T.teal,fontSize:".85rem",fontWeight:500}}>{fileSelected}</span>
              <button onClick={e=>{e.stopPropagation();setFileSelected(null);}}
                style={{background:"none",border:"none",cursor:"pointer",color:T.inkLight,fontSize:".9rem"}}>×</button>
            </div>
          ) : (
            <>
              <div style={{fontSize:"1.5rem",marginBottom:6}}>📎</div>
              <div style={{color:T.inkMid,fontSize:".82rem"}}>
                Clic para adjuntar archivo (PDF, JPG, PNG — máx. 10 MB)
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{display:"flex",gap:10}}>
        <Btn variant="secondary" onClick={onBack} style={{flexShrink:0}}>← Volver</Btn>
        <Btn disabled={!canContinue} onClick={()=>onNext(form)}
          style={{flex:1,justifyContent:"center",padding:"13px"}}>
          Continuar → Pago
        </Btn>
      </div>
    </div>
  );
}

// ─── STEP 3: PAYMENT ──────────────────────────────────────────
function StepPayment({ day, slot, formData, onNext, onBack }: any) {
  const [method, setMethod]   = useState<"CARD"|"SPEI">("CARD");
  const [loading, setLoading] = useState(false);
  const [cardNum, setCardNum] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [cardName, setCardName] = useState("");

  const price    = SPECIALIST.price;
  const stripeFee = SPECIALIST.feePassThrough ? Math.round(price * 0.04) : 0;
  const total    = price + stripeFee;

  function formatCard(v: string) {
    return v.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim();
  }
  function formatExp(v: string) {
    return v.replace(/\D/g,"").slice(0,4).replace(/(.{2})/,"$1/");
  }

  function pay() {
    if (method==="CARD" && (!cardNum||!cardExp||!cardCvc||!cardName)) return;
    setLoading(true);
    setTimeout(()=>{ setLoading(false); onNext(method); }, 2000);
  }

  const inputStyle: React.CSSProperties = {
    width:"100%", padding:"10px 12px", border:`1.5px solid ${T.border}`,
    borderRadius:8, fontFamily:"'Geist',sans-serif", fontSize:".9rem",
    color:T.ink, background:T.bg, outline:"none", boxSizing:"border-box" as any,
  };
  const Label = ({children}: any) => (
    <div style={{fontSize:".75rem",fontWeight:600,color:T.inkMid,
      textTransform:"uppercase",letterSpacing:".05em",marginBottom:5}}>{children}</div>
  );

  const canPay = method==="SPEI" || (cardNum.length>=19&&cardExp.length>=5&&cardCvc.length>=3&&cardName);

  return (
    <div>
      <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.5rem",color:T.ink,marginBottom:4}}>
        Pago seguro
      </h2>
      <p style={{color:T.inkMid,fontSize:".88rem",marginBottom:24}}>
        Tu pago está protegido por Stripe. La especialista recibe el dinero después de la consulta.
      </p>

      {/* Order summary */}
      <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:10,
        padding:"16px",marginBottom:20,boxShadow:T.shadow}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
          <div>
            <div style={{fontWeight:600,color:T.ink,fontSize:".9rem",marginBottom:2}}>
              Consulta — {SPECIALIST.name}
            </div>
            <div style={{color:T.inkMid,fontSize:".78rem"}}>
              {fmtDateLong(day.date)} · {slot} · {SPECIALIST.duration} min
            </div>
          </div>
          <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.2rem",color:T.ink}}>
            ${price.toLocaleString("es-MX")}
          </div>
        </div>
        {SPECIALIST.feePassThrough && (
          <div style={{display:"flex",justifyContent:"space-between",paddingTop:8,
            borderTop:`1px solid ${T.border}`,marginBottom:8}}>
            <span style={{color:T.inkLight,fontSize:".78rem"}}>Costo de procesamiento (4%)</span>
            <span style={{color:T.inkLight,fontSize:".78rem"}}>${stripeFee}</span>
          </div>
        )}
        <div style={{display:"flex",justifyContent:"space-between",paddingTop:10,
          borderTop:`1px solid ${T.border}`}}>
          <span style={{fontWeight:700,color:T.ink,fontSize:".88rem"}}>Total</span>
          <span style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.3rem",
            color:T.teal,fontWeight:400}}>${total.toLocaleString("es-MX")} MXN</span>
        </div>
      </div>

      {/* Payment method selector */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:20}}>
        {[
          { id:"CARD", icon:"💳", label:"Tarjeta", sub:"Débito o crédito" },
          { id:"SPEI", icon:"🏦", label:"Transferencia SPEI", sub:"Próximamente" },
        ].map(m=>(
          <button key={m.id}
            onClick={()=>m.id==="CARD"&&setMethod("CARD")}
            style={{padding:"12px 14px",borderRadius:9,border:"none",
              cursor:m.id==="SPEI"?"not-allowed":"pointer",
              fontFamily:"'Geist',sans-serif",textAlign:"left",transition:"all .15s",
              background:method===m.id?T.tealPale:T.bgCard,
              outline:method===m.id?`2px solid ${T.teal}`:`1.5px solid ${T.border}`,
              boxShadow:T.shadow, opacity:m.id==="SPEI"?.5:1}}>
            <div style={{fontSize:"1.2rem",marginBottom:4}}>{m.icon}</div>
            <div style={{fontWeight:600,color:T.ink,fontSize:".85rem",marginBottom:2}}>{m.label}</div>
            <div style={{color:T.inkLight,fontSize:".72rem"}}>{m.sub}</div>
            {m.id==="SPEI" && (
              <div style={{marginTop:4,background:T.goldPale,color:T.gold,fontSize:".65rem",
                fontWeight:700,padding:"2px 6px",borderRadius:50,display:"inline-block"}}>
                Próximamente
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Card form */}
      {method==="CARD" && (
        <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:10,
          padding:"18px",marginBottom:20,boxShadow:T.shadow}}>
          <div style={{marginBottom:12}}>
            <Label>Número de tarjeta</Label>
            <div style={{position:"relative"}}>
              <input style={{...inputStyle,paddingRight:40}} placeholder="1234 5678 9012 3456"
                value={cardNum} onChange={e=>setCardNum(formatCard(e.target.value))}/>
              <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",
                fontSize:"1rem"}}>
                {cardNum.startsWith("4")?"💳":cardNum.startsWith("5")?"💳":"💳"}
              </span>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            <div><Label>Vencimiento</Label>
              <input style={inputStyle} placeholder="MM/AA"
                value={cardExp} onChange={e=>setCardExp(formatExp(e.target.value))}/></div>
            <div><Label>CVV</Label>
              <input style={inputStyle} placeholder="123" maxLength={4}
                value={cardCvc} onChange={e=>setCardCvc(e.target.value.replace(/\D/g,""))}/></div>
          </div>
          <div><Label>Nombre en la tarjeta</Label>
            <input style={inputStyle} placeholder="Como aparece en la tarjeta"
              value={cardName} onChange={e=>setCardName(e.target.value)}/></div>
          <div style={{marginTop:10,display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:".75rem",color:T.inkLight}}>
              💡 Demo: usa <strong>4242 4242 4242 4242</strong> · cualquier fecha · cualquier CVV
            </span>
          </div>
        </div>
      )}

      {/* Security badges */}
      <div style={{display:"flex",gap:14,marginBottom:20,flexWrap:"wrap"}}>
        {["🔒 Pago cifrado SSL","🛡️ Stripe PCI DSS","↩️ Reembolso si cancelas con 6h+"].map((b,i)=>(
          <span key={i} style={{fontSize:".72rem",color:T.inkMid,display:"flex",
            alignItems:"center",gap:4}}>{b}</span>
        ))}
      </div>

      <div style={{display:"flex",gap:10}}>
        <Btn variant="secondary" onClick={onBack} style={{flexShrink:0}}>← Volver</Btn>
        <button onClick={pay} disabled={!canPay||loading}
          style={{flex:1,background:canPay&&!loading?T.teal:"#ccc",color:"#fff",border:"none",
            borderRadius:9,padding:"13px",fontWeight:700,fontSize:"1rem",cursor:canPay&&!loading?"pointer":"not-allowed",
            fontFamily:"'Geist',sans-serif",transition:"all .2s",
            boxShadow:canPay&&!loading?`0 4px 14px ${T.teal}44`:undefined}}>
          {loading ? (
            <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              <span style={{width:16,height:16,border:"2px solid rgba(255,255,255,.3)",
                borderTopColor:"#fff",borderRadius:"50%",
                display:"inline-block",animation:"spin .8s linear infinite"}}/>
              Procesando pago...
            </span>
          ) : `Pagar $${total.toLocaleString("es-MX")} MXN →`}
        </button>
      </div>
    </div>
  );
}

// ─── STEP 4: CONFIRMATION ─────────────────────────────────────
function StepConfirmation({ day, slot, formData, paymentMethod }: any) {
  const [showAccess, setShowAccess] = useState(false);
  const appointmentId = "c24-" + Math.random().toString(36).slice(2,8).toUpperCase();

  useEffect(()=>{
    const t = setTimeout(()=>setShowAccess(true), 1000);
    return ()=>clearTimeout(t);
  },[]);

  return (
    <div style={{textAlign:"center"}}>
      {/* Success animation */}
      <div style={{width:72,height:72,background:T.tealPale,borderRadius:"50%",
        display:"flex",alignItems:"center",justifyContent:"center",
        margin:"0 auto 20px",fontSize:"2rem",
        boxShadow:`0 0 0 12px ${T.teal}11`}}>
        ✅
      </div>

      <h2 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.8rem",color:T.ink,
        marginBottom:8}}>¡Consulta confirmada!</h2>
      <p style={{color:T.inkMid,fontSize:".9rem",marginBottom:28,lineHeight:1.6}}>
        Tu pago fue procesado. Enviamos la confirmación a{" "}
        <strong>{formData.email}</strong>
      </p>

      {/* Appointment details */}
      <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:12,
        padding:"20px",marginBottom:20,textAlign:"left",boxShadow:T.shadow}}>
        <div style={{display:"flex",gap:14,alignItems:"center",marginBottom:16,
          paddingBottom:16,borderBottom:`1px solid ${T.border}`}}>
          <div style={{width:44,height:44,background:`linear-gradient(135deg,${T.teal},${T.tealDark})`,
            borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.2rem"}}>
            👩‍⚕️
          </div>
          <div>
            <div style={{fontWeight:600,color:T.ink}}>{SPECIALIST.name}</div>
            <div style={{color:T.inkMid,fontSize:".82rem"}}>{SPECIALIST.specialty}</div>
          </div>
        </div>
        {[
          { icon:"📅", label:"Fecha y hora", value:`${fmtDateLong(day.date)} a las ${slot}` },
          { icon:"⏱", label:"Duración",      value:`${SPECIALIST.duration} minutos` },
          { icon:"💳", label:"Pago",          value:`$${SPECIALIST.price.toLocaleString("es-MX")} MXN — Procesado` },
          { icon:"🔖", label:"Folio",         value:appointmentId },
        ].map((r,i)=>(
          <div key={i} style={{display:"flex",gap:12,padding:"8px 0",
            borderBottom:i<3?`1px solid ${T.border}`:undefined}}>
            <span style={{fontSize:".95rem",width:22,textAlign:"center"}}>{r.icon}</span>
            <span style={{color:T.inkLight,fontSize:".82rem",flex:1}}>{r.label}</span>
            <span style={{color:T.ink,fontWeight:500,fontSize:".85rem",textAlign:"right"}}>{r.value}</span>
          </div>
        ))}
      </div>

      {/* Room access — appears after 1s */}
      <div style={{background:showAccess?T.greenPale:"#F5F3EE",
        border:`1px solid ${showAccess?"rgba(61,153,112,.25)":T.border}`,
        borderRadius:12,padding:"16px 20px",marginBottom:20,
        transition:"all .5s",opacity:showAccess?1:.5}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:showAccess?10:0}}>
          <span style={{fontSize:"1.1rem"}}>📹</span>
          <span style={{fontWeight:600,color:T.ink,fontSize:".88rem"}}>
            Link de videollamada
          </span>
          {showAccess && <span style={{background:"rgba(61,153,112,.15)",color:"#3D9970",
            fontSize:".68rem",fontWeight:700,padding:"2px 7px",borderRadius:50}}>Listo</span>}
        </div>
        {showAccess && (
          <>
            <p style={{color:T.inkMid,fontSize:".8rem",marginBottom:10,lineHeight:1.5}}>
              Tu sala estará disponible 5 minutos antes de la consulta. También te llegará por email.
            </p>
            <div style={{background:"#fff",border:`1px solid rgba(61,153,112,.2)`,
              borderRadius:7,padding:"9px 12px",display:"flex",alignItems:"center",
              justifyContent:"space-between",gap:8}}>
              <span style={{color:"#3D9970",fontSize:".78rem",fontFamily:"monospace",
                overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                app.consultorio24.com/sala/{appointmentId.toLowerCase()}
              </span>
              <button style={{background:"#3D9970",color:"#fff",border:"none",
                padding:"5px 12px",borderRadius:5,fontSize:".72rem",fontWeight:700,
                cursor:"pointer",fontFamily:"'Geist',sans-serif",flexShrink:0}}>
                Copiar
              </button>
            </div>
          </>
        )}
      </div>

      {/* Cancellation policy */}
      <div style={{background:"#FAFAF8",border:`1px solid ${T.border}`,borderRadius:9,
        padding:"12px 16px",marginBottom:24,textAlign:"left"}}>
        <p style={{fontSize:".78rem",color:T.inkMid,lineHeight:1.6}}>
          <strong>Política de cancelación:</strong> Puedes cancelar sin costo hasta{" "}
          <strong>6 horas antes</strong> de tu cita. Después de ese plazo, el cargo se mantiene.
        </p>
      </div>

      <Btn onClick={()=>window.location.reload()} variant="secondary"
        style={{width:"100%",justifyContent:"center"}}>
        ← Volver al inicio
      </Btn>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────
function Nav() {
  return (
    <div style={{background:"#fff",borderBottom:`1px solid ${T.border}`,padding:"0 24px",
      height:54,display:"flex",alignItems:"center",justifyContent:"space-between",
      position:"sticky",top:0,zIndex:50,boxShadow:"0 1px 0 rgba(0,0,0,.04)"}}>
      <div style={{display:"flex",alignItems:"center",gap:9}}>
        <div style={{width:28,height:28,background:T.teal,borderRadius:7,display:"flex",
          alignItems:"center",justifyContent:"center"}}>
          <svg viewBox="0 0 24 24" style={{width:14,height:14,fill:"white"}}>
            <rect x="11" y="6" width="2" height="12"/><rect x="6" y="11" width="12" height="2"/>
          </svg>
        </div>
        <span style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.05rem",color:T.ink}}>
          Consultorio24
        </span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        <span style={{fontSize:".72rem",color:T.inkLight}}>🔒</span>
        <span style={{fontSize:".75rem",color:T.inkLight}}>Pago seguro con Stripe</span>
      </div>
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────
export default function App() {
  const [step, setStep]           = useState(1);
  const [selectedDay, setDay]     = useState<any>(null);
  const [selectedSlot, setSlot]   = useState<string>("");
  const [formData, setFormData]   = useState<any>(null);
  const [payMethod, setPayMethod] = useState<string>("");

  return (
    <div style={{minHeight:"100vh",background:T.bg,fontFamily:"'Geist',sans-serif"}}>
      <style>{FONT}
        @keyframes spin{{from{{transform:rotate(0deg)}}to{{transform:rotate(360deg)}}}}
      </style>
      <Nav/>

      <div style={{maxWidth:680,margin:"0 auto",padding:"32px 20px 60px"}}>
        {/* Specialist header — always visible */}
        <div style={{background:T.bgCard,borderRadius:14,padding:"20px 24px",
          marginBottom:24,border:`1px solid ${T.border}`,boxShadow:T.shadow}}>
          <SpecialistCard compact={step>1}/>
          {step===1 && (
            <div style={{display:"flex",gap:16,marginTop:12,paddingTop:12,
              borderTop:`1px solid ${T.border}`}}>
              {[
                {icon:"⭐",label:"4.9 · 127 reseñas"},
                {icon:"🕐",label:"Responde en < 2h"},
                {icon:"📅",label:"Disponible esta semana"},
              ].map((b,i)=>(
                <span key={i} style={{display:"flex",alignItems:"center",gap:5,
                  fontSize:".75rem",color:T.inkMid}}>
                  <span>{b.icon}</span>{b.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Step indicator */}
        {step < 4 && <StepBar step={step}/>}

        {/* Step content */}
        <div style={{background:T.bgCard,borderRadius:14,padding:"28px",
          border:`1px solid ${T.border}`,boxShadow:T.shadowMd}}>
          {step===1 && (
            <StepSelectSlot onNext={(day,slot)=>{setDay(day);setSlot(slot);setStep(2);}}/>
          )}
          {step===2 && (
            <StepPatientForm day={selectedDay} slot={selectedSlot}
              onNext={(fd: any)=>{setFormData(fd);setStep(3);}}
              onBack={()=>setStep(1)}/>
          )}
          {step===3 && (
            <StepPayment day={selectedDay} slot={selectedSlot} formData={formData}
              onNext={(m: string)=>{setPayMethod(m);setStep(4);}}
              onBack={()=>setStep(2)}/>
          )}
          {step===4 && (
            <StepConfirmation day={selectedDay} slot={selectedSlot}
              formData={formData} paymentMethod={payMethod}/>
          )}
        </div>
      </div>
    </div>
  );
}

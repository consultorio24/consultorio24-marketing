import { useState, useEffect, useRef } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&display=swap');`;

const T = {
  bg:        "#0A0E14",
  bgCard:    "#111620",
  bgCard2:   "#161D2A",
  ink:       "#F0EEE9",
  inkMid:    "#8B9099",
  inkLight:  "#4A5260",
  teal:      "#0A7B6C",
  tealLight: "#12A08E",
  tealPale:  "rgba(10,123,108,.18)",
  gold:      "#C4963A",
  red:       "#D94F3D",
  green:     "#3D9970",
  greenGlow: "rgba(61,153,112,.25)",
  border:    "rgba(255,255,255,.07)",
};

// ─── MOCK APPOINTMENT ─────────────────────────────────────────
const APPOINTMENT = {
  id:           "c24-A1B2C3",
  specialist:   "Dra. Sofía Ramírez Vega",
  specialty:    "Psicología Clínica",
  patient:      "Carlos Mendoza",
  startTime:    new Date(Date.now() + 2 * 60 * 1000), // 2 min from now
  endTime:      new Date(Date.now() + 52 * 60 * 1000),
  duration:     50,
  price:        950,
  dailyRoom:    "https://consultorio24.daily.co/c24-a1b2c3",
  role:         "PATIENT" as "PATIENT"|"SPECIALIST",
};

// ─── HELPERS ──────────────────────────────────────────────────
function useCountdown(targetTime: Date) {
  const [diff, setDiff] = useState(targetTime.getTime() - Date.now());
  useEffect(() => {
    const t = setInterval(() => setDiff(targetTime.getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetTime]);
  const total = Math.max(0, Math.floor(diff / 1000));
  const mins  = Math.floor(total / 60);
  const secs  = total % 60;
  return { total, mins, secs, ready: diff <= 5 * 60 * 1000 };
}

function useElapsed(startedAt: Date | null) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setSecs(Math.floor((Date.now() - startedAt.getTime()) / 1000)), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  const m = Math.floor(secs / 60).toString().padStart(2,"0");
  const s = (secs % 60).toString().padStart(2,"0");
  return { secs, label: `${m}:${s}` };
}

function pad(n: number) { return n.toString().padStart(2,"0"); }

// ─── NAV ──────────────────────────────────────────────────────
function Nav({ role }: { role: "PATIENT"|"SPECIALIST" }) {
  return (
    <div style={{height:52,background:"rgba(0,0,0,.4)",borderBottom:`1px solid ${T.border}`,
      display:"flex",alignItems:"center",justifyContent:"space-between",
      padding:"0 24px",position:"fixed",top:0,left:0,right:0,zIndex:50,
      backdropFilter:"blur(12px)"}}>
      <div style={{display:"flex",alignItems:"center",gap:9}}>
        <div style={{width:26,height:26,background:T.teal,borderRadius:6,display:"flex",
          alignItems:"center",justifyContent:"center"}}>
          <svg viewBox="0 0 24 24" style={{width:13,height:13,fill:"white"}}>
            <rect x="11" y="6" width="2" height="12"/><rect x="6" y="11" width="12" height="2"/>
          </svg>
        </div>
        <span style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:".95rem"}}>
          Consultorio24
        </span>
      </div>
      <span style={{fontSize:".72rem",color:T.inkLight,background:"rgba(255,255,255,.06)",
        padding:"3px 10px",borderRadius:50,letterSpacing:".05em"}}>
        {role === "PATIENT" ? "👤 Paciente" : "👩‍⚕️ Especialista"}
      </span>
    </div>
  );
}

// ─── SCREEN 1: WAITING ROOM ───────────────────────────────────
function WaitingRoom({
  role, appointment, onEnter, onRoleSwitch
}: {
  role: "PATIENT"|"SPECIALIST";
  appointment: typeof APPOINTMENT;
  onEnter: () => void;
  onRoleSwitch: () => void;
}) {
  const { mins, secs, ready } = useCountdown(appointment.startTime);
  const [checklist, setChecklist] = useState({
    cam: false, mic: false, internet: false,
  });
  const allChecked = Object.values(checklist).every(Boolean);

  // Auto-check items with a delay
  useEffect(() => {
    setTimeout(() => setChecklist(p => ({ ...p, internet: true })), 600);
    setTimeout(() => setChecklist(p => ({ ...p, cam: true })), 1400);
    setTimeout(() => setChecklist(p => ({ ...p, mic: true })), 2000);
  }, []);

  const startStr = appointment.startTime.toLocaleTimeString("es-MX", {
    hour: "2-digit", minute: "2-digit",
  });
  const dateStr = appointment.startTime.toLocaleDateString("es-MX", {
    weekday: "long", day: "numeric", month: "long",
  });

  return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",padding:"72px 24px 40px",
      fontFamily:"'Geist',sans-serif"}}>
      <style>{FONT}
        @keyframes pulse {{0%,100%{{opacity:1}}50%{{opacity:.4}}}}
        @keyframes fadeUp {{from{{opacity:0;transform:translateY(16px)}}to{{opacity:1;transform:none}}}}
        @keyframes spin   {{to{{transform:rotate(360deg)}}}}
      </style>

      {/* Ambient glow */}
      <div style={{position:"fixed",top:"20%",left:"50%",transform:"translateX(-50%)",
        width:500,height:300,background:`radial-gradient(ellipse, ${T.tealPale}, transparent 70%)`,
        pointerEvents:"none",zIndex:0}}/>

      <div style={{position:"relative",zIndex:1,width:"100%",maxWidth:500,
        animation:"fadeUp .5s ease both"}}>

        {/* Appointment card */}
        <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:16,
          padding:"28px",marginBottom:16,boxShadow:"0 8px 40px rgba(0,0,0,.4)"}}>

          {/* Specialist info */}
          <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:24,
            paddingBottom:20,borderBottom:`1px solid ${T.border}`}}>
            <div style={{width:52,height:52,borderRadius:"50%",flexShrink:0,
              background:`linear-gradient(135deg,${T.teal},#085C50)`,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.4rem",
              boxShadow:`0 0 0 3px ${T.tealPale}`}}>
              {role === "PATIENT" ? "👩‍⚕️" : "🙋"}
            </div>
            <div>
              <div style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1.15rem",
                marginBottom:2}}>
                {role === "PATIENT" ? appointment.specialist : appointment.patient}
              </div>
              <div style={{color:T.inkMid,fontSize:".78rem"}}>
                {role === "PATIENT" ? appointment.specialty : "Paciente"}
              </div>
            </div>
            <div style={{marginLeft:"auto",textAlign:"right"}}>
              <div style={{fontSize:".68rem",color:T.inkLight,marginBottom:2}}>Folio</div>
              <div style={{fontFamily:"monospace",color:T.inkMid,fontSize:".78rem"}}>
                {appointment.id}
              </div>
            </div>
          </div>

          {/* Countdown */}
          <div style={{textAlign:"center",marginBottom:24}}>
            <div style={{fontSize:".72rem",fontWeight:700,color:T.inkLight,
              textTransform:"uppercase",letterSpacing:".1em",marginBottom:10}}>
              {ready ? "¡Tu sala está lista!" : "La consulta comienza en"}
            </div>

            {ready ? (
              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                <span style={{width:8,height:8,borderRadius:"50%",background:T.green,
                  display:"inline-block",animation:"pulse 1.5s ease-in-out infinite",
                  boxShadow:`0 0 0 4px ${T.greenGlow}`}}/>
                <span style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.4rem",
                  color:T.green}}>Sala abierta</span>
              </div>
            ) : (
              <div style={{display:"flex",justifyContent:"center",gap:12}}>
                {[
                  { val:pad(mins), label:"min" },
                  { val:pad(secs), label:"seg" },
                ].map((u,i)=>(
                  <div key={i} style={{textAlign:"center"}}>
                    <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"3rem",
                      color:T.ink,lineHeight:1,background:T.bgCard2,borderRadius:10,
                      padding:"10px 18px",border:`1px solid ${T.border}`,minWidth:72}}>
                      {u.val}
                    </div>
                    <div style={{fontSize:".65rem",color:T.inkLight,marginTop:4,
                      textTransform:"uppercase",letterSpacing:".08em"}}>{u.label}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{marginTop:12,fontSize:".82rem",color:T.inkMid}}>
              {dateStr} · {startStr} · {appointment.duration} min
            </div>
          </div>

          {/* Checklist */}
          <div style={{background:T.bgCard2,borderRadius:10,padding:"14px 16px",
            border:`1px solid ${T.border}`,marginBottom:20}}>
            <div style={{fontSize:".72rem",fontWeight:700,color:T.inkLight,
              textTransform:"uppercase",letterSpacing:".08em",marginBottom:10}}>
              Verificación técnica
            </div>
            {[
              { key:"internet", icon:"🌐", label:"Conexión a internet"        },
              { key:"cam",      icon:"📷", label:"Cámara detectada"           },
              { key:"mic",      icon:"🎤", label:"Micrófono detectado"        },
            ].map(item=>(
              <div key={item.key} style={{display:"flex",alignItems:"center",gap:10,
                marginBottom:8,padding:"6px 0",
                borderBottom:item.key!=="mic"?`1px solid ${T.border}`:undefined}}>
                <span style={{fontSize:"1rem",width:20,textAlign:"center"}}>{item.icon}</span>
                <span style={{flex:1,fontSize:".82rem",color:T.inkMid}}>{item.label}</span>
                {(checklist as any)[item.key] ? (
                  <span style={{color:T.green,fontSize:".78rem",fontWeight:700}}>✓ Listo</span>
                ) : (
                  <span style={{width:14,height:14,border:"2px solid rgba(255,255,255,.15)",
                    borderTopColor:T.tealLight,borderRadius:"50%",
                    display:"inline-block",animation:"spin .7s linear infinite"}}/>
                )}
              </div>
            ))}
          </div>

          {/* Enter button */}
          <button
            onClick={onEnter}
            disabled={!allChecked}
            style={{width:"100%",padding:"14px",border:"none",borderRadius:10,
              background:allChecked?T.teal:"rgba(255,255,255,.06)",
              color:allChecked?"#fff":T.inkLight,
              fontFamily:"'Geist',sans-serif",fontWeight:700,fontSize:"1rem",
              cursor:allChecked?"pointer":"not-allowed",transition:"all .2s",
              boxShadow:allChecked?`0 4px 20px ${T.tealPale}`:undefined}}>
            {allChecked
              ? (ready ? "🟢 Entrar a la consulta →" : "📹 Entrar a la sala de espera →")
              : "Verificando dispositivos..."}
          </button>
        </div>

        {/* Role toggle (demo only) */}
        <div style={{textAlign:"center"}}>
          <button onClick={onRoleSwitch}
            style={{background:"transparent",border:`1px solid ${T.border}`,
              color:T.inkLight,padding:"6px 14px",borderRadius:50,cursor:"pointer",
              fontFamily:"'Geist',sans-serif",fontSize:".72rem"}}>
            Demo: cambiar a {role==="PATIENT"?"Especialista":"Paciente"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN 2: ACTIVE CALL ────────────────────────────────────
function ActiveCall({
  role, appointment, onEnd
}: {
  role: "PATIENT"|"SPECIALIST";
  appointment: typeof APPOINTMENT;
  onEnd: () => void;
}) {
  const startedAt = useRef(new Date());
  const { secs, label: elapsed } = useElapsed(startedAt.current);
  const [muted, setMuted]       = useState(false);
  const [camOff, setCamOff]     = useState(false);
  const [fullscreen, setFull]   = useState(false);
  const [showInfo, setInfo]     = useState(false);
  const [endConfirm, setEndConfirm] = useState(false);

  const validated = secs >= 360; // 6 min threshold

  return (
    <div style={{height:"100vh",background:"#000",display:"flex",flexDirection:"column",
      fontFamily:"'Geist',sans-serif",position:"relative"}}>
      <style>{FONT}
        @keyframes pulse{{0%,100%{{opacity:1}}50%{{opacity:.35}}}}
        @keyframes fadeUp{{from{{opacity:0;transform:translateY(10px)}}to{{opacity:1;transform:none}}}}
      </style>

      {/* Main video area */}
      <div style={{flex:1,position:"relative",background:"#0A0A0A",
        display:"flex",alignItems:"center",justifyContent:"center"}}>

        {/* Remote video placeholder */}
        <div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",
          justifyContent:"center",flexDirection:"column",
          background:"linear-gradient(160deg,#0D1520,#0A0E14)"}}>
          <div style={{width:96,height:96,borderRadius:"50%",
            background:`linear-gradient(135deg,${T.teal},#085C50)`,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:"2.8rem",marginBottom:16,
            boxShadow:`0 0 0 4px ${T.tealPale}, 0 0 40px ${T.tealPale}`}}>
            {role==="PATIENT"?"👩‍⚕️":"🙋"}
          </div>
          <div style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.2rem",
            color:T.ink,marginBottom:4}}>
            {role==="PATIENT"?appointment.specialist:appointment.patient}
          </div>
          <div style={{color:T.inkMid,fontSize:".8rem"}}>
            {role==="PATIENT"?appointment.specialty:"Paciente"}
          </div>
          <div style={{marginTop:12,display:"flex",alignItems:"center",gap:6}}>
            <span style={{width:6,height:6,borderRadius:"50%",background:T.green,
              animation:"pulse 2s ease-in-out infinite",
              boxShadow:`0 0 0 3px ${T.greenGlow}`}}/>
            <span style={{color:T.inkMid,fontSize:".75rem"}}>Conectado</span>
          </div>
          <div style={{marginTop:8,color:T.inkLight,fontSize:".72rem"}}>
            (Sala Daily.co activa — conecta tu API key para video real)
          </div>
        </div>

        {/* Self-view pip */}
        <div style={{position:"absolute",bottom:20,right:20,width:160,height:110,
          background:camOff?"#1A1A2E":"#0D1A2E",borderRadius:10,overflow:"hidden",
          border:`2px solid rgba(255,255,255,.12)`,
          boxShadow:"0 4px 20px rgba(0,0,0,.5)",
          display:"flex",alignItems:"center",justifyContent:"center"}}>
          {camOff ? (
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:"1.5rem",marginBottom:4}}>🚫</div>
              <div style={{fontSize:".65rem",color:T.inkLight}}>Cámara apagada</div>
            </div>
          ) : (
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:"1.5rem",marginBottom:4}}>
                {role==="PATIENT"?"🙋":"👩‍⚕️"}
              </div>
              <div style={{fontSize:".65rem",color:T.inkMid}}>Tú</div>
            </div>
          )}
        </div>

        {/* Validation badge */}
        <div style={{position:"absolute",top:70,left:"50%",transform:"translateX(-50%)",
          animation:"fadeUp .4s ease both"}}>
          {validated ? (
            <div style={{background:"rgba(61,153,112,.2)",border:"1px solid rgba(61,153,112,.35)",
              borderRadius:50,padding:"6px 16px",display:"flex",alignItems:"center",gap:7}}>
              <span style={{width:6,height:6,borderRadius:"50%",background:T.green,
                boxShadow:`0 0 0 3px ${T.greenGlow}`}}/>
              <span style={{color:T.green,fontSize:".75rem",fontWeight:600}}>
                Consulta válida · {elapsed}
              </span>
            </div>
          ) : (
            <div style={{background:"rgba(196,150,58,.15)",border:"1px solid rgba(196,150,58,.3)",
              borderRadius:50,padding:"6px 16px",display:"flex",alignItems:"center",gap:7}}>
              <span style={{width:6,height:6,borderRadius:"50%",background:T.gold,
                animation:"pulse 1.5s ease-in-out infinite"}}/>
              <span style={{color:T.gold,fontSize:".75rem",fontWeight:600}}>
                Validando · {elapsed} / 06:00 mín.
              </span>
            </div>
          )}
        </div>

        {/* Info panel overlay */}
        {showInfo && (
          <div style={{position:"absolute",top:70,left:20,
            background:"rgba(10,14,20,.92)",border:`1px solid ${T.border}`,
            borderRadius:12,padding:"16px 18px",backdropFilter:"blur(12px)",minWidth:240,
            animation:"fadeUp .2s ease both"}}>
            <div style={{fontSize:".7rem",fontWeight:700,color:T.inkLight,
              textTransform:"uppercase",letterSpacing:".08em",marginBottom:10}}>
              Detalles de la consulta
            </div>
            {[
              [role==="PATIENT"?"Especialista":"Paciente",
               role==="PATIENT"?appointment.specialist:appointment.patient],
              ["Inicio",   appointment.startTime.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"})],
              ["Duración", `${appointment.duration} min`],
              ["Sala",     appointment.id],
            ].map(([k,v],i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",
                padding:"5px 0",borderBottom:i<3?`1px solid ${T.border}`:undefined}}>
                <span style={{color:T.inkLight,fontSize:".75rem"}}>{k}</span>
                <span style={{color:T.ink,fontSize:".78rem",fontWeight:500,maxWidth:140,
                  textAlign:"right",overflow:"hidden",textOverflow:"ellipsis",
                  whiteSpace:"nowrap"}}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div style={{height:72,background:"rgba(10,14,20,.95)",
        borderTop:`1px solid ${T.border}`,
        display:"flex",alignItems:"center",justifyContent:"center",gap:14,
        backdropFilter:"blur(16px)"}}>

        {/* Mic */}
        <CtrlBtn
          icon={muted?"🔇":"🎤"}
          label={muted?"Activar mic":"Silenciar"}
          active={!muted}
          onClick={()=>setMuted(p=>!p)}
        />

        {/* Cam */}
        <CtrlBtn
          icon={camOff?"📷":"📹"}
          label={camOff?"Activar cam":"Apagar cam"}
          active={!camOff}
          onClick={()=>setCamOff(p=>!p)}
        />

        {/* Info */}
        <CtrlBtn
          icon="ℹ️"
          label="Detalles"
          active={showInfo}
          onClick={()=>setInfo(p=>!p)}
        />

        {/* End call */}
        <button
          onClick={()=>setEndConfirm(true)}
          style={{background:T.red,color:"#fff",border:"none",borderRadius:10,
            padding:"10px 22px",cursor:"pointer",fontFamily:"'Geist',sans-serif",
            fontWeight:700,fontSize:".88rem",display:"flex",alignItems:"center",gap:7,
            boxShadow:`0 4px 16px rgba(217,79,61,.4)`}}>
          ✕ Terminar
        </button>
      </div>

      {/* End confirm modal */}
      {endConfirm && (
        <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,.7)",
          display:"flex",alignItems:"center",justifyContent:"center",
          backdropFilter:"blur(6px)"}}>
          <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:16,
            padding:"28px",maxWidth:380,width:"90%",textAlign:"center",
            animation:"fadeUp .2s ease both",boxShadow:"0 16px 60px rgba(0,0,0,.6)"}}>
            <div style={{fontSize:"2rem",marginBottom:12}}>
              {validated?"✅":"⚠️"}
            </div>
            <h3 style={{fontFamily:"'Instrument Serif',serif",fontSize:"1.3rem",
              color:T.ink,marginBottom:8}}>
              {validated?"¿Terminar la consulta?":"¿Terminar antes de 6 minutos?"}
            </h3>
            <p style={{color:T.inkMid,fontSize:".85rem",marginBottom:24,lineHeight:1.6}}>
              {validated
                ? `Tiempo en consulta: ${elapsed}. La cita se marcará como completada automáticamente.`
                : `Solo llevan ${elapsed} de los 6 minutos mínimos. Si terminas ahora, la cita entrará en revisión.`}
            </p>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setEndConfirm(false)}
                style={{flex:1,padding:"11px",border:`1px solid ${T.border}`,borderRadius:8,
                  background:"transparent",color:T.inkMid,cursor:"pointer",
                  fontFamily:"'Geist',sans-serif",fontWeight:600,fontSize:".88rem"}}>
                Cancelar
              </button>
              <button onClick={onEnd}
                style={{flex:1,padding:"11px",border:"none",borderRadius:8,
                  background:T.red,color:"#fff",cursor:"pointer",
                  fontFamily:"'Geist',sans-serif",fontWeight:700,fontSize:".88rem"}}>
                Sí, terminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CONTROL BUTTON ───────────────────────────────────────────
function CtrlBtn({ icon, label, active, onClick }: any) {
  return (
    <button onClick={onClick}
      style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,
        background:active?"rgba(255,255,255,.08)":"rgba(255,255,255,.04)",
        border:`1px solid ${active?"rgba(255,255,255,.12)":"rgba(255,255,255,.06)"}`,
        borderRadius:10,padding:"8px 14px",cursor:"pointer",transition:"all .15s",
        minWidth:64}}>
      <span style={{fontSize:"1.1rem"}}>{icon}</span>
      <span style={{fontSize:".6rem",color:active?"rgba(255,255,255,.5)":"rgba(255,255,255,.25)",
        fontFamily:"'Geist',sans-serif",whiteSpace:"nowrap"}}>{label}</span>
    </button>
  );
}

// ─── SCREEN 3: POST-CALL ──────────────────────────────────────
function PostCall({
  role, appointment, duration
}: {
  role: "PATIENT"|"SPECIALIST";
  appointment: typeof APPOINTMENT;
  duration: number;
}) {
  const validated = duration >= 360;
  const durationLabel = `${Math.floor(duration/60)}:${pad(duration%60)}`;

  return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",padding:"80px 24px 40px",
      fontFamily:"'Geist',sans-serif"}}>
      <style>{FONT}
        @keyframes fadeUp{{from{{opacity:0;transform:translateY(16px)}}to{{opacity:1;transform:none}}}}
      </style>

      {/* Ambient */}
      <div style={{position:"fixed",top:"15%",left:"50%",transform:"translateX(-50%)",
        width:400,height:250,pointerEvents:"none",
        background:validated
          ?`radial-gradient(ellipse,rgba(61,153,112,.18),transparent 70%)`
          :`radial-gradient(ellipse,rgba(196,150,58,.15),transparent 70%)`}}/>

      <div style={{position:"relative",zIndex:1,width:"100%",maxWidth:480,
        animation:"fadeUp .5s ease both"}}>

        {/* Icon */}
        <div style={{width:72,height:72,borderRadius:"50%",margin:"0 auto 20px",
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:"2rem",
          background:validated?"rgba(61,153,112,.15)":"rgba(196,150,58,.15)",
          boxShadow:`0 0 0 12px ${validated?"rgba(61,153,112,.06)":"rgba(196,150,58,.06)"}`}}>
          {validated?"✅":"⚠️"}
        </div>

        <h1 style={{fontFamily:"'Instrument Serif',serif",fontSize:"2rem",color:T.ink,
          textAlign:"center",marginBottom:8}}>
          {validated
            ? "Consulta completada"
            : "Consulta en revisión"}
        </h1>
        <p style={{color:T.inkMid,fontSize:".88rem",textAlign:"center",
          marginBottom:28,lineHeight:1.6}}>
          {validated
            ? role==="PATIENT"
              ? "Tu sesión fue registrada. El especialista recibirá el pago automáticamente."
              : "La sesión fue validada. Tu pago se liberará el próximo viernes."
            : "La duración fue menor a 6 minutos. Un administrador revisará el caso pronto."}
        </p>

        {/* Summary card */}
        <div style={{background:T.bgCard,border:`1px solid ${T.border}`,borderRadius:14,
          padding:"20px",marginBottom:16,boxShadow:"0 8px 40px rgba(0,0,0,.4)"}}>

          <div style={{display:"flex",gap:14,alignItems:"center",marginBottom:18,
            paddingBottom:16,borderBottom:`1px solid ${T.border}`}}>
            <div style={{width:44,height:44,borderRadius:"50%",
              background:`linear-gradient(135deg,${T.teal},#085C50)`,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.2rem"}}>
              {role==="PATIENT"?"👩‍⚕️":"🙋"}
            </div>
            <div>
              <div style={{fontFamily:"'Instrument Serif',serif",color:T.ink,fontSize:"1rem"}}>
                {role==="PATIENT"?appointment.specialist:appointment.patient}
              </div>
              <div style={{color:T.inkMid,fontSize:".78rem"}}>
                {role==="PATIENT"?appointment.specialty:"Paciente"}
              </div>
            </div>
          </div>

          {[
            { icon:"⏱", label:"Duración de la sesión", value:durationLabel           },
            { icon:"📅", label:"Fecha",
              value:appointment.startTime.toLocaleDateString("es-MX",
                {weekday:"long",day:"numeric",month:"long"})                           },
            { icon:"🔖", label:"Folio",                 value:appointment.id          },
            ...(validated
              ? role==="PATIENT"
                ? [{ icon:"✅", label:"Estado",          value:"Consulta válida"       }]
                : [{ icon:"💰", label:"Pago programado", value:"Próximo viernes"       }]
              : [{ icon:"🔍", label:"Estado",            value:"En revisión — admin notificado" }])
          ].map((r,i,arr)=>(
            <div key={i} style={{display:"flex",gap:12,alignItems:"center",
              padding:"9px 0",borderBottom:i<arr.length-1?`1px solid ${T.border}`:undefined}}>
              <span style={{fontSize:".95rem",width:22,textAlign:"center"}}>{r.icon}</span>
              <span style={{color:T.inkLight,fontSize:".8rem",flex:1}}>{r.label}</span>
              <span style={{color:T.ink,fontWeight:500,fontSize:".85rem",textAlign:"right"}}>
                {r.value}
              </span>
            </div>
          ))}
        </div>

        {/* CTA */}
        {role==="PATIENT" ? (
          <button style={{width:"100%",padding:"13px",border:"none",borderRadius:10,
            background:T.teal,color:"#fff",fontFamily:"'Geist',sans-serif",
            fontWeight:700,fontSize:".95rem",cursor:"pointer",
            boxShadow:`0 4px 20px ${T.tealPale}`}}>
            Reservar otra consulta →
          </button>
        ) : (
          <button style={{width:"100%",padding:"13px",border:`1px solid ${T.border}`,
            borderRadius:10,background:"transparent",color:T.inkMid,
            fontFamily:"'Geist',sans-serif",fontWeight:600,fontSize:".9rem",cursor:"pointer"}}>
            ← Volver al dashboard
          </button>
        )}
      </div>
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<"waiting"|"call"|"post">("waiting");
  const [role,   setRole]   = useState<"PATIENT"|"SPECIALIST">("PATIENT");
  const callStarted = useRef<Date|null>(null);
  const [callDuration, setCallDuration] = useState(0);

  function enterCall() {
    callStarted.current = new Date();
    setScreen("call");
  }

  function endCall() {
    const dur = callStarted.current
      ? Math.floor((Date.now() - callStarted.current.getTime()) / 1000)
      : 0;
    setCallDuration(dur);
    setScreen("post");
  }

  function switchRole() {
    setRole(r => r==="PATIENT"?"SPECIALIST":"PATIENT");
    setScreen("waiting");
  }

  return (
    <>
      <style>{FONT}</style>
      <Nav role={role}/>
      {screen==="waiting" && (
        <WaitingRoom
          role={role}
          appointment={APPOINTMENT}
          onEnter={enterCall}
          onRoleSwitch={switchRole}
        />
      )}
      {screen==="call" && (
        <ActiveCall
          role={role}
          appointment={APPOINTMENT}
          onEnd={endCall}
        />
      )}
      {screen==="post" && (
        <PostCall
          role={role}
          appointment={APPOINTMENT}
          duration={callDuration}
        />
      )}
    </>
  );
}

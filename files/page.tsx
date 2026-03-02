"use client";

import { useEffect, useState, useCallback } from "react";

type AppointmentStatus = "pending_payment" | "confirmed" | "canceled" | "completed" | "disputed";

interface Appointment {
  id: string;
  patient_name: string;
  patient_email: string;
  scheduled_at: string;
  duration_minutes: number;
  price: number;
  currency: string;
  status: AppointmentStatus;
  daily_room_url: string | null;
  refunded: boolean;
}

interface Specialist {
  id: string;
  username: string;
  full_name: string;
  email: string;
  specialty: string;
  currency: string;
  stripe_account_id: string | null;
  is_approved: boolean;
}

interface Stats {
  totalRevenue: number;
  thisMonthRevenue: number;
  thisMonthCount: number;
  completedTotal: number;
  commissionRate: number;
  nextThreshold: number;
}

function fmt(price: number, currency: string) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency, minimumFractionDigits: 0 }).format(price);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", timeZone: "America/Mexico_City",
  });
}

function isJoinable(scheduledAt: string): boolean {
  const h = (new Date(scheduledAt).getTime() - Date.now()) / (1000 * 60 * 60);
  return h <= 0.5 && h > -2;
}

const STATUS_META: Record<AppointmentStatus, { label: string; color: string }> = {
  pending_payment: { label: "Pendiente", color: "#C9A84C" },
  confirmed:       { label: "Confirmada", color: "#4ade80" },
  canceled:        { label: "Cancelada", color: "#ef4444" },
  completed:       { label: "Completada", color: "#8898C4" },
  disputed:        { label: "En disputa", color: "#f97316" },
};

// ── OTP Login ─────────────────────────────────────────────────────────────────

function OTPLogin({ onVerified }: { onVerified: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth/otp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    setLoading(false);
    if (!res.ok) { setError("No se pudo enviar el código."); return; }
    setOtpSent(true);
  }

  async function verifyOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth/otp/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, token: otp }) });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? "Código incorrecto."); return; }
    onVerified(email);
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand"><span className="gold">Consultorio</span>24</div>
        <h1 className="auth-title">Dashboard especialistas</h1>
        <p className="auth-sub">{otpSent ? `Código enviado a ${email}` : "Accede con tu correo registrado"}</p>
        {!otpSent ? (
          <form onSubmit={sendOTP} className="auth-form">
            <div className="fg"><label>Correo electrónico</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" required autoFocus />
            </div>
            {error && <p className="err">{error}</p>}
            <button className="btn-primary btn-full" disabled={loading}>{loading ? "Enviando…" : "Enviar código"}</button>
          </form>
        ) : (
          <form onSubmit={verifyOTP} className="auth-form">
            <div className="fg"><label>Código de 6 dígitos</label>
              <input type="text" inputMode="numeric" maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" required autoFocus />
            </div>
            {error && <p className="err">{error}</p>}
            <button className="btn-primary btn-full" disabled={loading || otp.length < 6}>{loading ? "Verificando…" : "Acceder"}</button>
            <button type="button" className="btn-ghost btn-full" style={{ marginTop: "0.5rem" }} onClick={() => { setOtpSent(false); setOtp(""); }}>Cambiar correo</button>
          </form>
        )}
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [specialist, setSpecialist] = useState<Specialist | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const fetchDashboard = useCallback(async (forEmail: string) => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/dashboard?email=${encodeURIComponent(forEmail)}`);
      if (res.status === 404) { setError("No encontramos un especialista con este correo."); return; }
      if (!res.ok) throw new Error("Error al cargar el dashboard.");
      const data = await res.json();
      setSpecialist(data.specialist);
      setAppointments(data.appointments);
      setStats(data.stats);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (email) fetchDashboard(email); }, [email, fetchDashboard]);

  async function handleRefund(appointmentId: string) {
    if (!confirm("¿Emitir reembolso completo? Esta acción no se puede deshacer.")) return;
    setRefunding(appointmentId);
    try {
      const res = await fetch(`/api/appointments/${appointmentId}/refund`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specialistEmail: email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error.");
      showToast("Reembolso emitido correctamente.");
      await fetchDashboard(email!);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error al reembolsar.");
    } finally { setRefunding(null); }
  }

  if (!email) return (<><style>{styles}</style><OTPLogin onVerified={setEmail} /></>);

  const now = Date.now();
  const upcoming = appointments.filter(a =>
    ["confirmed", "pending_payment"].includes(a.status) &&
    new Date(a.scheduled_at).getTime() > now - 2 * 60 * 60 * 1000
  );
  const past = appointments.filter(a => !upcoming.includes(a));
  const displayed = activeTab === "upcoming" ? upcoming : past;

  return (
    <>
      <style>{styles}</style>
      <div className="layout">

        {/* Sidebar */}
        <aside className="sidebar">
          <div className="brand"><span className="gold">C</span>24</div>
          <nav className="nav">
            <span className="nav-item active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
              Dashboard
            </span>
            {specialist && (
              <a href={`/${specialist.username}`} target="_blank" rel="noopener noreferrer" className="nav-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                Mi perfil público
              </a>
            )}
            <a href="/onboarding" className="nav-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>
              Configuración
            </a>
          </nav>
          <div className="sidebar-footer">
            {specialist && (
              <div className="sidebar-user">
                <div className="s-avatar">{specialist.full_name.charAt(0)}</div>
                <div>
                  <p className="s-name">{specialist.full_name}</p>
                  <p className="s-spec">{specialist.specialty}</p>
                </div>
              </div>
            )}
            <button className="btn-out" onClick={() => setEmail(null)}>Cerrar sesión</button>
          </div>
        </aside>

        {/* Main */}
        <main className="main">
          <div className="main-hdr">
            <div>
              <h1 className="main-title">Dashboard</h1>
              <p className="main-sub">{new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
            {specialist && !specialist.is_approved && (
              <div className="pending-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                Cuenta en revisión — te notificaremos cuando sea aprobada
              </div>
            )}
          </div>

          {loading ? (
            <div className="loading-c"><div className="spinner"/><p>Cargando…</p></div>
          ) : error ? (
            <div className="error-c"><p>{error}</p><button className="btn-ghost" onClick={() => fetchDashboard(email!)}>Reintentar</button></div>
          ) : (
            <>
              {/* Stats */}
              {stats && (
                <div className="stats-grid">
                  {[
                    { label: "Ingresos este mes", value: fmt(stats.thisMonthRevenue, specialist?.currency ?? "MXN"), sub: `${stats.thisMonthCount} consulta${stats.thisMonthCount !== 1 ? "s" : ""}`, accent: true },
                    { label: "Comisión actual", value: `${(stats.commissionRate * 100).toFixed(1)}%`, sub: stats.commissionRate > 0.043 ? `${stats.nextThreshold} consultas para 4.3%` : "¡Tasa mínima activa! 🎉" },
                    { label: "Consultas completadas", value: String(stats.completedTotal), sub: "histórico total" },
                    { label: "Ingresos totales", value: fmt(stats.totalRevenue, specialist?.currency ?? "MXN"), sub: "histórico total" },
                  ].map((s) => (
                    <div key={s.label} className={`stat-card ${s.accent ? "accent" : ""}`}>
                      <p className="stat-label">{s.label}</p>
                      <p className="stat-val">{s.value}</p>
                      <p className="stat-sub">{s.sub}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Stripe warning */}
              {specialist && !specialist.stripe_account_id && (
                <div className="stripe-warn">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  <span>No has conectado tu cuenta bancaria. Los pacientes no pueden reservar hasta que lo hagas.</span>
                  <a href="/onboarding" className="stripe-cta">Conectar Stripe →</a>
                </div>
              )}

              {/* Appointments */}
              <div className="table-box">
                <div className="table-hdr">
                  <h2 className="section-title">Citas</h2>
                  <div className="tabs">
                    {(["upcoming", "past"] as const).map(tab => (
                      <button key={tab} className={`tab ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>
                        {tab === "upcoming" ? "Próximas" : "Historial"}
                        <span className="tab-n">{tab === "upcoming" ? upcoming.length : past.length}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {displayed.length === 0 ? (
                  <p className="empty-t">{activeTab === "upcoming" ? "No tienes citas próximas." : "No hay citas en el historial."}</p>
                ) : (
                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Paciente</th>
                          <th>Fecha</th>
                          <th>Estado</th>
                          <th>Monto</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayed.map(appt => {
                          const meta = STATUS_META[appt.status];
                          const joinable = isJoinable(appt.scheduled_at) && appt.status === "confirmed";
                          return (
                            <tr key={appt.id} className={appt.status === "canceled" ? "row-dim" : ""}>
                              <td>
                                <p className="r-name">{appt.patient_name}</p>
                                <p className="r-email">{appt.patient_email}</p>
                              </td>
                              <td className="td-date">{fmtDate(appt.scheduled_at)}</td>
                              <td>
                                <span className="s-badge" style={{ color: meta.color, borderColor: meta.color }}>{meta.label}</span>
                                {appt.refunded && <span className="ref-tag">Reembolsado</span>}
                              </td>
                              <td className="td-price">{fmt(appt.price, appt.currency)}</td>
                              <td className="td-act">
                                {joinable && appt.daily_room_url && (
                                  <a href={appt.daily_room_url} target="_blank" rel="noopener noreferrer" className="btn-join">
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                                    Iniciar
                                  </a>
                                )}
                                {appt.status === "confirmed" && !joinable && appt.daily_room_url && (
                                  <a href={appt.daily_room_url} target="_blank" rel="noopener noreferrer" className="btn-lnk">Link sala →</a>
                                )}
                                {appt.status === "confirmed" && !appt.refunded && (
                                  <button className="btn-ref" onClick={() => handleRefund(appt.id)} disabled={refunding === appt.id}>
                                    {refunding === appt.id ? "…" : "Reembolsar"}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {toast && (
        <div className="toast">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {toast}
        </div>
      )}
    </>
  );
}

const styles = `
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  :root{--navy:#0B1740;--card:#1A2A6B;--gold:#C9A84C;--violet:#5B5EF4;--text:#F0EDE6;--muted:#8898C4;--border:rgba(200,168,76,.15);--r:10px}
  html,body{background:var(--navy);color:var(--text);font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;min-height:100vh}
  .layout{display:flex;min-height:100vh}
  .sidebar{width:220px;flex-shrink:0;background:#090f2e;border-right:1px solid var(--border);display:flex;flex-direction:column;padding:1.5rem 1rem;position:sticky;top:0;height:100vh}
  .main{flex:1;padding:2rem 2.5rem;max-width:1080px}
  .brand{font-family:Georgia,serif;font-size:1.3rem;margin-bottom:2.5rem;text-align:center}
  .gold{color:var(--gold)}
  .nav{display:flex;flex-direction:column;gap:.2rem;flex:1}
  .nav-item{display:flex;align-items:center;gap:.55rem;padding:.6rem .8rem;border-radius:8px;text-decoration:none;color:var(--muted);font-size:.83rem;cursor:default;transition:background .15s,color .15s}
  .nav-item.active{background:rgba(91,94,244,.12);color:#a5a7ff}
  a.nav-item:hover{background:rgba(91,94,244,.08);color:var(--text);cursor:pointer}
  .sidebar-footer{border-top:1px solid var(--border);padding-top:1rem;display:flex;flex-direction:column;gap:.65rem}
  .sidebar-user{display:flex;align-items:center;gap:.6rem}
  .s-avatar{width:30px;height:30px;border-radius:50%;background:var(--card);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-size:.8rem;color:var(--gold);flex-shrink:0}
  .s-name{font-size:.75rem;font-weight:600}
  .s-spec{font-size:.68rem;color:var(--muted)}
  .btn-out{background:none;border:1px solid var(--border);color:var(--muted);border-radius:6px;padding:.4rem;font-size:.73rem;cursor:pointer;width:100%}
  .btn-out:hover{color:var(--text)}
  .main-hdr{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:2rem;flex-wrap:wrap;gap:1rem}
  .main-title{font-family:Georgia,serif;font-size:1.7rem;font-weight:400}
  .main-sub{color:var(--muted);font-size:.78rem;margin-top:.2rem;text-transform:capitalize}
  .pending-badge{display:flex;align-items:center;gap:.4rem;background:rgba(201,168,76,.08);border:1px solid rgba(201,168,76,.25);color:var(--gold);border-radius:8px;padding:.55rem .9rem;font-size:.75rem}
  .stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:.9rem;margin-bottom:1.6rem}
  .stat-card{background:var(--card);border:1px solid var(--border);border-radius:var(--r);padding:1.1rem}
  .stat-card.accent{border-color:rgba(91,94,244,.4);background:rgba(91,94,244,.07)}
  .stat-label{font-size:.68rem;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin-bottom:.45rem}
  .stat-val{font-family:Georgia,serif;font-size:1.45rem}
  .stat-card.accent .stat-val{color:#a5a7ff}
  .stat-sub{font-size:.7rem;color:var(--muted);margin-top:.25rem}
  .stripe-warn{display:flex;align-items:center;gap:.7rem;background:rgba(249,115,22,.07);border:1px solid rgba(249,115,22,.22);border-radius:8px;padding:.85rem 1rem;margin-bottom:1.6rem;font-size:.82rem;color:#fdba74;flex-wrap:wrap}
  .stripe-warn svg{flex-shrink:0}
  .stripe-warn span{flex:1}
  .stripe-cta{background:#f97316;color:#fff;border-radius:6px;padding:.35rem .8rem;font-size:.75rem;font-weight:600;text-decoration:none;white-space:nowrap}
  .table-box{background:var(--card);border:1px solid var(--border);border-radius:var(--r);overflow:hidden}
  .table-hdr{display:flex;justify-content:space-between;align-items:center;padding:1rem 1.3rem;border-bottom:1px solid var(--border);flex-wrap:wrap;gap:.6rem}
  .section-title{font-family:Georgia,serif;font-size:1rem;font-weight:400}
  .tabs{display:flex;gap:.2rem}
  .tab{background:none;border:1px solid var(--border);color:var(--muted);border-radius:6px;padding:.35rem .75rem;font-size:.76rem;cursor:pointer;display:flex;align-items:center;gap:.35rem;transition:all .15s}
  .tab.active{background:rgba(91,94,244,.14);border-color:var(--violet);color:var(--text)}
  .tab-n{background:rgba(255,255,255,.07);border-radius:20px;padding:.08rem .45rem;font-size:.67rem}
  .tbl-wrap{overflow-x:auto}
  .tbl{width:100%;border-collapse:collapse;font-size:.82rem}
  .tbl th{text-align:left;padding:.65rem 1.3rem;font-size:.67rem;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--border)}
  .tbl td{padding:.85rem 1.3rem;border-bottom:1px solid rgba(200,168,76,.06);vertical-align:middle}
  .tbl tr:last-child td{border-bottom:none}
  .row-dim td{opacity:.5}
  .r-name{font-weight:600}
  .r-email{font-size:.72rem;color:var(--muted);margin-top:.12rem}
  .td-date{white-space:nowrap;color:var(--muted);font-size:.78rem}
  .td-price{font-family:Georgia,serif;white-space:nowrap}
  .td-act{white-space:nowrap;display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}
  .s-badge{font-size:.65rem;font-weight:600;letter-spacing:.07em;text-transform:uppercase;border:1px solid;border-radius:20px;padding:.18rem .55rem}
  .ref-tag{font-size:.62rem;background:rgba(74,222,128,.1);color:#4ade80;border-radius:20px;padding:.12rem .45rem;margin-left:.35rem}
  .btn-join{display:inline-flex;align-items:center;gap:.3rem;background:var(--violet);color:#fff;text-decoration:none;padding:.32rem .7rem;border-radius:6px;font-size:.72rem;font-weight:600}
  .btn-lnk{font-size:.72rem;color:var(--gold);text-decoration:none}
  .btn-ref{background:none;border:1px solid rgba(239,68,68,.3);color:#f87171;border-radius:6px;padding:.28rem .6rem;font-size:.7rem;cursor:pointer}
  .btn-ref:disabled{opacity:.4;cursor:not-allowed}
  .empty-t{padding:3rem;text-align:center;color:var(--muted);font-size:.83rem}
  .auth-screen{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1.5rem}
  .auth-card{background:var(--card);border:1px solid var(--border);border-radius:var(--r);padding:2.5rem;width:100%;max-width:400px}
  .auth-title{font-family:Georgia,serif;font-size:1.4rem;font-weight:400;text-align:center;margin-bottom:.35rem}
  .auth-sub{color:var(--muted);font-size:.83rem;text-align:center;margin-bottom:1.6rem}
  .auth-form{display:flex;flex-direction:column;gap:1rem}
  .fg{display:flex;flex-direction:column;gap:.38rem}
  .fg label{font-size:.72rem;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
  .fg input{background:var(--navy);border:1px solid var(--border);border-radius:8px;color:var(--text);padding:.68rem .88rem;font-size:.88rem;outline:none;width:100%;transition:border-color .15s}
  .fg input:focus{border-color:var(--violet)}
  .fg input::placeholder{color:var(--muted)}
  .err{color:#f87171;font-size:.78rem}
  .btn-primary{background:var(--violet);color:#fff;border:none;border-radius:8px;padding:.72rem 1.5rem;font-size:.88rem;font-weight:600;cursor:pointer;transition:background .2s}
  .btn-primary:hover{background:#4a4de0}
  .btn-primary:disabled{opacity:.55;cursor:not-allowed}
  .btn-full{width:100%;text-align:center;display:block}
  .btn-ghost{background:none;border:1px solid var(--border);color:var(--muted);border-radius:8px;padding:.62rem 1.2rem;font-size:.83rem;cursor:pointer}
  .btn-ghost:hover{color:var(--text)}
  .loading-c,.error-c{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4rem;gap:1rem;color:var(--muted);text-align:center}
  .spinner{width:30px;height:30px;border:3px solid var(--border);border-top-color:var(--violet);border-radius:50%;animation:spin .8s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  .toast{position:fixed;bottom:2rem;right:2rem;background:#1e2f6e;border:1px solid rgba(74,222,128,.28);color:#4ade80;border-radius:8px;padding:.8rem 1.1rem;display:flex;align-items:center;gap:.5rem;font-size:.82rem;z-index:200;animation:slideUp .2s ease}
  @keyframes slideUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
  @media(max-width:768px){.layout{flex-direction:column}.sidebar{width:100%;height:auto;position:static;flex-direction:row;flex-wrap:wrap;padding:.85rem;gap:.75rem}.sidebar .nav{flex-direction:row;flex:0}.sidebar .sidebar-footer{border:none;padding:0;flex-direction:row}.main{padding:1.25rem}.stats-grid{grid-template-columns:1fr 1fr}}
`;

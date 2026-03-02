"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";

// ─── Types ────────────────────────────────────────────────────────────────────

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
  canceled_at: string | null;
  refunded: boolean;
  specialist: {
    full_name: string;
    specialty: string;
    photo_url: string | null;
    username: string;
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Mexico_City",
  });
}

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(price);
}

function hoursUntil(iso: string): number {
  return (new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60);
}

function isJoinable(appt: Appointment): boolean {
  if (appt.status !== "confirmed" || !appt.daily_room_url) return false;
  const hours = hoursUntil(appt.scheduled_at);
  return hours <= 0.5 && hours > -2; // 30 min before up to 2 hours after
}

function isCancelable(appt: Appointment): boolean {
  return appt.status === "confirmed" && hoursUntil(appt.scheduled_at) > 0;
}

const STATUS_LABELS: Record<AppointmentStatus, { label: string; color: string }> = {
  pending_payment: { label: "Pendiente de pago", color: "#C9A84C" },
  confirmed: { label: "Confirmada", color: "#4ade80" },
  canceled: { label: "Cancelada", color: "#ef4444" },
  completed: { label: "Completada", color: "#8898C4" },
  disputed: { label: "En disputa", color: "#f97316" },
};

// ─── OTP Auth Flow ────────────────────────────────────────────────────────────

function OTPLogin({ onVerified }: { onVerified: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function requestOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("No se pudo enviar el código.");
      setOtpSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al enviar código.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token: otp }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? "Código incorrecto.");
      }
      onVerified(email);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al verificar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-gold">Consultorio</span>24
        </div>
        <h1 className="auth-title">Mis citas</h1>
        <p className="auth-sub">
          {otpSent
            ? `Ingresa el código que enviamos a ${email}`
            : "Ingresa tu correo para ver tus citas"}
        </p>

        {!otpSent ? (
          <form onSubmit={requestOTP} className="auth-form">
            <div className="form-group">
              <label>Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
                autoFocus
              />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? "Enviando…" : "Enviar código"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOTP} className="auth-form">
            <div className="form-group">
              <label>Código de 6 dígitos</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                required
                autoFocus
              />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary btn-full" disabled={loading || otp.length < 6}>
              {loading ? "Verificando…" : "Acceder"}
            </button>
            <button
              type="button"
              className="btn-ghost btn-full"
              onClick={() => { setOtpSent(false); setOtp(""); setError(""); }}
            >
              Cambiar correo
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Appointment Card ─────────────────────────────────────────────────────────

function AppointmentCard({
  appt,
  onCancel,
}: {
  appt: Appointment;
  onCancel: (id: string) => void;
}) {
  const status = STATUS_LABELS[appt.status];
  const joinable = isJoinable(appt);
  const cancelable = isCancelable(appt);
  const refundEligible = hoursUntil(appt.scheduled_at) > 6;

  return (
    <div className={`appt-card ${appt.status}`}>
      <div className="appt-card-top">
        <div className="appt-specialist">
          {appt.specialist.photo_url ? (
            <img src={appt.specialist.photo_url} alt={appt.specialist.full_name} className="spec-avatar" />
          ) : (
            <div className="spec-avatar spec-avatar-placeholder">
              {appt.specialist.full_name.charAt(0)}
            </div>
          )}
          <div>
            <p className="spec-name">{appt.specialist.full_name}</p>
            <p className="spec-specialty">{appt.specialist.specialty}</p>
          </div>
        </div>
        <span className="status-badge" style={{ color: status.color, borderColor: status.color }}>
          {status.label}
        </span>
      </div>

      <div className="appt-details">
        <div className="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>{formatDateTime(appt.scheduled_at)}</span>
        </div>
        <div className="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span>{appt.duration_minutes} minutos</span>
        </div>
        <div className="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          <span>{formatPrice(appt.price, appt.currency)}</span>
          {appt.refunded && <span className="refunded-badge">Reembolsado</span>}
        </div>
      </div>

      <div className="appt-actions">
        {joinable && appt.daily_room_url && (
          <a
            href={appt.daily_room_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-join"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
            Entrar a videollamada
          </a>
        )}

        {appt.status === "confirmed" && !joinable && (
          <a
            href={appt.daily_room_url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-link-room"
            style={!appt.daily_room_url ? { pointerEvents: "none", opacity: 0.4 } : {}}
          >
            Ver link de videollamada →
          </a>
        )}

        {cancelable && (
          <button className="btn-cancel" onClick={() => onCancel(appt.id)}>
            Cancelar cita
            {refundEligible && <span className="cancel-note"> (reembolso completo)</span>}
            {!refundEligible && <span className="cancel-note no-refund"> (sin reembolso)</span>}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Cancel Confirm Modal ─────────────────────────────────────────────────────

function CancelModal({
  appt,
  onConfirm,
  onClose,
  loading,
}: {
  appt: Appointment;
  onConfirm: () => void;
  onClose: () => void;
  loading: boolean;
}) {
  const eligible = hoursUntil(appt.scheduled_at) > 6;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">¿Cancelar esta cita?</h2>
        <p className="modal-body">
          <strong>{appt.specialist.full_name}</strong> · {formatDateTime(appt.scheduled_at)}
        </p>
        <div className={`refund-notice ${eligible ? "eligible" : "not-eligible"}`}>
          {eligible ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Recibirás un reembolso completo de {formatPrice(appt.price, appt.currency)}.
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              La cancelación es con menos de 6 horas de anticipación. No se emitirá reembolso.
            </>
          )}
        </div>
        <div className="modal-actions">
          <button className="btn-ghost" onClick={onClose} disabled={loading}>Regresar</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Cancelando…" : "Sí, cancelar cita"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MisCitasPage() {
  const searchParams = useSearchParams();
  const successParam = searchParams?.get("success");
  const emailParam = searchParams?.get("email");

  const [email, setEmail] = useState<string | null>(emailParam);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [successMessage, setSuccessMessage] = useState(
    successParam === "1" ? "¡Pago exitoso! Tu cita ha sido confirmada." : null
  );

  const fetchAppointments = useCallback(async (forEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments?email=${encodeURIComponent(forEmail)}`);
      if (!res.ok) throw new Error("No se pudieron cargar tus citas.");
      const data: Appointment[] = await res.json();
      setAppointments(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error desconocido.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (email) fetchAppointments(email);
  }, [email, fetchAppointments]);

  async function handleCancel() {
    if (!cancelTarget || !email) return;
    setCanceling(true);
    try {
      const res = await fetch(`/api/appointments/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientEmail: email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al cancelar.");
      setSuccessMessage(data.message);
      setCancelTarget(null);
      // Refresh appointments
      await fetchAppointments(email);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error al cancelar la cita.");
    } finally {
      setCanceling(false);
    }
  }

  // Not logged in → show OTP flow
  if (!email) {
    return (
      <>
        <style>{styles}</style>
        <OTPLogin onVerified={(e) => setEmail(e)} />
      </>
    );
  }

  const upcoming = appointments.filter((a) =>
    ["pending_payment", "confirmed"].includes(a.status) &&
    new Date(a.scheduled_at) > new Date(Date.now() - 2 * 60 * 60 * 1000)
  );
  const past = appointments.filter((a) => !upcoming.includes(a));

  return (
    <>
      <style>{styles}</style>
      <div className="page">
        <header className="page-header">
          <div>
            <div className="brand-small">
              <span className="brand-gold">Consultorio</span>24
            </div>
            <h1 className="page-title">Mis citas</h1>
            <p className="page-sub">{email}</p>
          </div>
          <button className="btn-ghost btn-sm" onClick={() => setEmail(null)}>
            Cambiar correo
          </button>
        </header>

        {successMessage && (
          <div className="success-banner" onClick={() => setSuccessMessage(null)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            {successMessage}
          </div>
        )}

        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
            <p>Cargando tus citas…</p>
          </div>
        ) : error ? (
          <div className="error-center">
            <p>{error}</p>
            <button className="btn-primary" onClick={() => fetchAppointments(email)}>Reintentar</button>
          </div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <p>No tienes citas registradas con este correo.</p>
            <a href="/directorio" className="btn-primary" style={{ display: "inline-block", marginTop: "0.5rem" }}>
              Buscar especialistas
            </a>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section className="appt-section">
                <h2 className="section-title">Próximas</h2>
                <div className="appt-list">
                  {upcoming.map((a) => (
                    <AppointmentCard key={a.id} appt={a} onCancel={(id) => setCancelTarget(appointments.find((x) => x.id === id)!)} />
                  ))}
                </div>
              </section>
            )}
            {past.length > 0 && (
              <section className="appt-section">
                <h2 className="section-title">Historial</h2>
                <div className="appt-list">
                  {past.map((a) => (
                    <AppointmentCard key={a.id} appt={a} onCancel={(id) => setCancelTarget(appointments.find((x) => x.id === id)!)} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {cancelTarget && (
          <CancelModal
            appt={cancelTarget}
            onConfirm={handleCancel}
            onClose={() => setCancelTarget(null)}
            loading={canceling}
          />
        )}
      </div>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --navy: #0B1740;
    --navy-card: #1A2A6B;
    --gold: #C9A84C;
    --violet: #5B5EF4;
    --text: #F0EDE6;
    --muted: #8898C4;
    --border: rgba(200,168,76,0.15);
    --danger: #ef4444;
    --success: #4ade80;
    --radius: 12px;
  }

  html, body { background: var(--navy); color: var(--text); font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; min-height: 100vh; }

  .page { max-width: 720px; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
  .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
  .brand-small { font-family: Georgia, serif; font-size: 0.9rem; color: var(--muted); margin-bottom: 0.3rem; }
  .brand-gold { color: var(--gold); }
  .page-title { font-family: Georgia, serif; font-size: 1.8rem; font-weight: 400; }
  .page-sub { color: var(--muted); font-size: 0.82rem; margin-top: 0.25rem; }

  /* ── Auth ── */
  .auth-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
  .auth-card { background: var(--navy-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 2.5rem; width: 100%; max-width: 400px; }
  .brand { font-family: Georgia, serif; font-size: 1.5rem; font-weight: 400; text-align: center; margin-bottom: 1.5rem; }
  .auth-title { font-family: Georgia, serif; font-size: 1.5rem; font-weight: 400; text-align: center; margin-bottom: 0.4rem; }
  .auth-sub { color: var(--muted); font-size: 0.85rem; text-align: center; margin-bottom: 1.75rem; }

  /* ── Form base ── */
  .auth-form { display: flex; flex-direction: column; gap: 1.1rem; }
  .form-group { display: flex; flex-direction: column; gap: 0.4rem; }
  .form-group label { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .form-group input { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; color: var(--text); padding: 0.7rem 0.9rem; font-size: 0.9rem; outline: none; width: 100%; transition: border-color 0.15s; }
  .form-group input:focus { border-color: var(--violet); }
  .form-group input::placeholder { color: var(--muted); }
  .form-error { color: #f87171; font-size: 0.8rem; }

  /* ── Buttons ── */
  .btn-primary { background: var(--violet); color: #fff; border: none; border-radius: 8px; padding: 0.75rem 1.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: background 0.2s; text-decoration: none; }
  .btn-primary:hover { background: #4a4de0; }
  .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn-full { width: 100%; text-align: center; display: block; }
  .btn-ghost { background: none; border: 1px solid var(--border); color: var(--muted); border-radius: 8px; padding: 0.65rem 1.2rem; font-size: 0.85rem; cursor: pointer; transition: border-color 0.15s, color 0.15s; }
  .btn-ghost:hover { border-color: var(--muted); color: var(--text); }
  .btn-sm { padding: 0.45rem 0.9rem; font-size: 0.78rem; }
  .btn-danger { background: var(--danger); color: #fff; border: none; border-radius: 8px; padding: 0.75rem 1.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
  .btn-danger:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn-join { display: inline-flex; align-items: center; gap: 0.4rem; background: var(--violet); color: #fff; text-decoration: none; padding: 0.6rem 1.2rem; border-radius: 8px; font-size: 0.85rem; font-weight: 600; transition: background 0.2s; }
  .btn-join:hover { background: #4a4de0; }
  .btn-link-room { font-size: 0.82rem; color: var(--gold); text-decoration: none; }
  .btn-cancel { background: none; border: none; color: #f87171; font-size: 0.82rem; cursor: pointer; padding: 0; text-align: left; }
  .cancel-note { color: var(--muted); }
  .no-refund { color: #ef4444; }

  /* ── Banners ── */
  .success-banner { background: rgba(74,222,128,0.12); border: 1px solid rgba(74,222,128,0.3); border-radius: 8px; padding: 0.9rem 1.1rem; margin-bottom: 1.75rem; display: flex; align-items: center; gap: 0.6rem; font-size: 0.88rem; color: var(--success); cursor: pointer; }

  /* ── Section ── */
  .appt-section { margin-bottom: 2.5rem; }
  .section-title { font-family: Georgia, serif; font-size: 1.1rem; font-weight: 400; margin-bottom: 1rem; color: var(--muted); }
  .appt-list { display: flex; flex-direction: column; gap: 1rem; }

  /* ── Appointment Card ── */
  .appt-card { background: var(--navy-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.25rem; transition: border-color 0.2s; }
  .appt-card.confirmed { border-left: 3px solid #4ade80; }
  .appt-card.canceled { opacity: 0.65; }
  .appt-card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
  .appt-specialist { display: flex; align-items: center; gap: 0.75rem; }
  .spec-avatar { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; border: 1px solid var(--border); }
  .spec-avatar-placeholder { width: 42px; height: 42px; border-radius: 50%; background: #0B1740; border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; font-family: Georgia, serif; font-size: 1rem; color: var(--gold); }
  .spec-name { font-size: 0.95rem; font-weight: 600; }
  .spec-specialty { font-size: 0.75rem; color: var(--muted); margin-top: 0.1rem; }
  .status-badge { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; border: 1px solid; border-radius: 20px; padding: 0.25rem 0.65rem; white-space: nowrap; }

  .appt-details { display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1rem; }
  .detail-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.83rem; color: var(--muted); }
  .detail-row svg { flex-shrink: 0; }
  .refunded-badge { font-size: 0.68rem; background: rgba(74,222,128,0.15); color: #4ade80; border-radius: 20px; padding: 0.15rem 0.55rem; margin-left: 0.4rem; }

  .appt-actions { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; border-top: 1px solid var(--border); padding-top: 0.85rem; }

  /* ── Modal ── */
  .modal-backdrop { position: fixed; inset: 0; background: rgba(11,23,64,0.88); backdrop-filter: blur(6px); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 1rem; }
  .modal { background: #111e50; border: 1px solid var(--border); border-radius: var(--radius); width: 100%; max-width: 440px; padding: 1.75rem; }
  .modal-title { font-family: Georgia, serif; font-size: 1.2rem; font-weight: 400; margin-bottom: 0.5rem; }
  .modal-body { font-size: 0.88rem; color: var(--muted); margin-bottom: 1.25rem; }
  .refund-notice { display: flex; align-items: flex-start; gap: 0.5rem; padding: 0.9rem; border-radius: 8px; font-size: 0.85rem; margin-bottom: 1.5rem; }
  .refund-notice.eligible { background: rgba(74,222,128,0.1); color: #4ade80; border: 1px solid rgba(74,222,128,0.2); }
  .refund-notice.not-eligible { background: rgba(239,68,68,0.1); color: #f87171; border: 1px solid rgba(239,68,68,0.2); }
  .refund-notice svg { flex-shrink: 0; margin-top: 2px; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }

  /* ── Loading / Error / Empty ── */
  .loading-center, .error-center, .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 1rem; gap: 1rem; color: var(--muted); text-align: center; }
  .spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--violet); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media (max-width: 500px) {
    .appt-card-top { flex-direction: column; gap: 0.75rem; }
    .modal-actions { flex-direction: column-reverse; }
    .btn-ghost, .btn-danger { width: 100%; text-align: center; }
  }
`;

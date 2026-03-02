"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Specialist {
  id: string;
  username: string;
  full_name: string;
  email: string;
  specialty: string;
  bio: string;
  photo_url: string | null;
  price_per_session: number;
  currency: string;
  languages: string[];
  years_experience: number;
  cal_username: string;
  stripe_account_id: string;
  is_public: boolean;
  is_approved: boolean;
}

interface TimeSlot {
  time: string; // ISO string
  label: string; // "10:00 AM"
}

interface BookingForm {
  name: string;
  email: string;
  slot: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(price);
}

function formatSlotLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDateHeading(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
}

function groupSlotsByDay(slots: TimeSlot[]): Record<string, TimeSlot[]> {
  const groups: Record<string, TimeSlot[]> = {};
  for (const slot of slots) {
    const day = new Date(slot.time).toISOString().slice(0, 10);
    if (!groups[day]) groups[day] = [];
    groups[day].push(slot);
  }
  return groups;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SpecialistProfilePage() {
  const params = useParams();
  const username = params?.username as string;

  const [specialist, setSpecialist] = useState<Specialist | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSpecialist, setLoadingSpecialist] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BookingForm>({ name: "", email: "", slot: null });
  const [submitting, setSubmitting] = useState(false);

  // ── Fetch Specialist from Supabase ─────────────────────────────────────────
  useEffect(() => {
    if (!username) return;

    async function fetchSpecialist() {
      setLoadingSpecialist(true);
      setError(null);
      try {
        const res = await fetch(`/api/specialists/${username}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("Especialista no encontrado.");
          throw new Error("Error al cargar el perfil.");
        }
        const data: Specialist = await res.json();
        setSpecialist(data);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Error desconocido.");
      } finally {
        setLoadingSpecialist(false);
      }
    }

    fetchSpecialist();
  }, [username]);

  // ── Fetch Cal.com Slots ────────────────────────────────────────────────────
  const fetchSlots = useCallback(async (calUsername: string) => {
    setLoadingSlots(true);
    try {
      // Get slots for the next 7 days
      const dateFrom = new Date();
      const dateTo = new Date();
      dateTo.setDate(dateTo.getDate() + 7);

      const params = new URLSearchParams({
        calUsername,
        dateFrom: dateFrom.toISOString().slice(0, 10),
        dateTo: dateTo.toISOString().slice(0, 10),
      });

      const res = await fetch(`/api/cal/slots?${params}`);
      if (!res.ok) throw new Error("No se pudieron cargar los horarios.");
      const data: { slots: string[] } = await res.json();

      const formatted: TimeSlot[] = data.slots.map((iso) => ({
        time: iso,
        label: formatSlotLabel(iso),
      }));
      setSlots(formatted);
    } catch {
      // Silently fail — slots will just be empty
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (specialist?.cal_username) {
      fetchSlots(specialist.cal_username);
    }
  }, [specialist, fetchSlots]);

  // ── Open modal with pre-selected slot ────────────────────────────────────
  function openModal(slotTime?: string) {
    setForm({ name: "", email: "", slot: slotTime ?? null });
    setModalOpen(true);
  }

  // ── Submit: create checkout session ───────────────────────────────────────
  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!form.slot || !form.name || !form.email || !specialist) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specialistId: specialist.id,
          patientName: form.name,
          patientEmail: form.email,
          scheduledAt: form.slot,
          price: specialist.price_per_session,
          currency: specialist.currency,
        }),
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? "Error al iniciar el pago.");
      }

      const { checkoutUrl } = await res.json();
      window.location.href = checkoutUrl;
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error al procesar el pago.");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Render States ─────────────────────────────────────────────────────────

  if (loadingSpecialist) return <LoadingScreen />;
  if (error || !specialist) return <ErrorScreen message={error ?? "Perfil no disponible."} />;

  const groupedSlots = groupSlotsByDay(slots);
  const dayKeys = Object.keys(groupedSlots).sort();

  return (
    <>
      <style>{styles}</style>
      <div className="page">

        {/* ── Hero / Profile Header ── */}
        <header className="profile-hero">
          <div className="hero-inner">
            <div className="avatar-wrap">
              {specialist.photo_url ? (
                <img src={specialist.photo_url} alt={specialist.full_name} className="avatar" />
              ) : (
                <div className="avatar avatar-placeholder">
                  {specialist.full_name.charAt(0)}
                </div>
              )}
            </div>
            <div className="profile-info">
              <p className="specialty-tag">{specialist.specialty}</p>
              <h1 className="name">{specialist.full_name}</h1>
              <div className="meta-row">
                {specialist.years_experience > 0 && (
                  <span className="meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    {specialist.years_experience} años de experiencia
                  </span>
                )}
                {specialist.languages?.length > 0 && (
                  <span className="meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    {specialist.languages.join(", ")}
                  </span>
                )}
              </div>
              <p className="bio">{specialist.bio}</p>
              <div className="price-cta">
                <div className="price">
                  <span className="price-amount">{formatPrice(specialist.price_per_session, specialist.currency)}</span>
                  <span className="price-label">por consulta · 50 min</span>
                </div>
                <button className="btn-primary" onClick={() => openModal()}>
                  Reservar consulta
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* ── Availability Section ── */}
        <section className="availability-section">
          <h2 className="section-title">Horarios disponibles</h2>
          <p className="section-sub">Próximos 7 días · Zona horaria: Ciudad de México</p>

          {loadingSlots ? (
            <div className="slots-loading">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-day">
                  <div className="skeleton-heading" />
                  <div className="skeleton-row">
                    {[1, 2, 3, 4].map((j) => <div key={j} className="skeleton-slot" />)}
                  </div>
                </div>
              ))}
            </div>
          ) : dayKeys.length === 0 ? (
            <div className="empty-slots">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <p>No hay horarios disponibles esta semana.</p>
              <p className="empty-sub">Vuelve pronto o contáctanos para más información.</p>
            </div>
          ) : (
            <div className="days-list">
              {dayKeys.map((day) => (
                <div key={day} className="day-group">
                  <h3 className="day-heading">{formatDateHeading(day)}</h3>
                  <div className="slots-grid">
                    {groupedSlots[day].map((slot) => (
                      <button
                        key={slot.time}
                        className="slot-btn"
                        onClick={() => openModal(slot.time)}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Booking Modal ── */}
        {modalOpen && (
          <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Reservar con {specialist.full_name}</h2>
                <button className="modal-close" onClick={() => setModalOpen(false)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              <form onSubmit={handleCheckout} className="modal-form">
                {/* Slot selector */}
                <div className="form-group">
                  <label>Horario seleccionado</label>
                  <select
                    value={form.slot ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value || null }))}
                    required
                  >
                    <option value="">Selecciona un horario…</option>
                    {slots.map((s) => (
                      <option key={s.time} value={s.time}>
                        {formatDateHeading(s.time)} · {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Patient info */}
                <div className="form-group">
                  <label>Tu nombre completo</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="María García López"
                    required
                    autoComplete="name"
                  />
                </div>

                <div className="form-group">
                  <label>Tu correo electrónico</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="maria@ejemplo.com"
                    required
                    autoComplete="email"
                  />
                  <p className="field-note">Te enviaremos la confirmación y el link de videollamada aquí.</p>
                </div>

                {/* Summary */}
                <div className="order-summary">
                  <div className="summary-row">
                    <span>Consulta · 50 min</span>
                    <span>{formatPrice(specialist.price_per_session, specialist.currency)}</span>
                  </div>
                  <div className="summary-row summary-note">
                    <span>Cancelación gratuita si cancelas con &gt;6 horas de anticipación</span>
                  </div>
                </div>

                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? "Redirigiendo al pago…" : `Pagar ${formatPrice(specialist.price_per_session, specialist.currency)}`}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </>
  );
}

// ─── Loading / Error States ───────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <>
      <style>{styles}</style>
      <div className="page loading-page">
        <div className="spinner" />
        <p>Cargando perfil…</p>
      </div>
    </>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <>
      <style>{styles}</style>
      <div className="page error-page">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <h2>{message}</h2>
        <a href="/directorio" className="btn-primary" style={{ display: "inline-block", marginTop: "1rem" }}>Ver directorio</a>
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
    --radius: 12px;
  }

  html, body { background: var(--navy); color: var(--text); font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; min-height: 100vh; }

  .page { max-width: 860px; margin: 0 auto; padding: 0 1.25rem 4rem; }

  /* ── Profile Hero ── */
  .profile-hero { padding: 3rem 0 2rem; border-bottom: 1px solid var(--border); }
  .hero-inner { display: flex; gap: 2rem; align-items: flex-start; }
  .avatar-wrap { flex-shrink: 0; }
  .avatar { width: 110px; height: 110px; border-radius: 50%; object-fit: cover; border: 2px solid var(--gold); }
  .avatar-placeholder { width: 110px; height: 110px; border-radius: 50%; background: var(--navy-card); border: 2px solid var(--gold); display: flex; align-items: center; justify-content: center; font-family: Georgia, serif; font-size: 2.5rem; color: var(--gold); }
  .specialty-tag { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); margin-bottom: 0.4rem; }
  .name { font-family: Georgia, 'Times New Roman', serif; font-size: 2rem; font-weight: 400; color: var(--text); margin-bottom: 0.75rem; line-height: 1.2; }
  .meta-row { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 0.85rem; }
  .meta-item { display: flex; align-items: center; gap: 0.35rem; font-size: 0.82rem; color: var(--muted); }
  .bio { font-size: 0.92rem; color: var(--muted); line-height: 1.65; max-width: 540px; margin-bottom: 1.5rem; }
  .price-cta { display: flex; align-items: center; gap: 1.5rem; flex-wrap: wrap; }
  .price { display: flex; flex-direction: column; }
  .price-amount { font-family: Georgia, serif; font-size: 1.6rem; color: var(--text); }
  .price-label { font-size: 0.75rem; color: var(--muted); margin-top: 0.1rem; }
  .btn-primary { background: var(--violet); color: #fff; border: none; border-radius: var(--radius); padding: 0.75rem 1.75rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: background 0.2s, transform 0.1s; text-decoration: none; display: inline-block; }
  .btn-primary:hover { background: #4a4de0; }
  .btn-primary:active { transform: scale(0.98); }
  .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-full { width: 100%; text-align: center; }

  /* ── Availability Section ── */
  .availability-section { padding: 2.5rem 0; }
  .section-title { font-family: Georgia, serif; font-size: 1.4rem; font-weight: 400; margin-bottom: 0.3rem; }
  .section-sub { font-size: 0.8rem; color: var(--muted); margin-bottom: 2rem; }

  .days-list { display: flex; flex-direction: column; gap: 2rem; }
  .day-heading { font-size: 0.8rem; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--gold); margin-bottom: 0.75rem; }
  .slots-grid { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .slot-btn { background: var(--navy-card); border: 1px solid var(--border); color: var(--text); border-radius: 8px; padding: 0.5rem 1rem; font-size: 0.85rem; cursor: pointer; transition: background 0.15s, border-color 0.15s; }
  .slot-btn:hover { background: var(--violet); border-color: var(--violet); }

  /* ── Skeleton ── */
  .skeleton-day { margin-bottom: 1.5rem; }
  .skeleton-heading { width: 120px; height: 12px; border-radius: 4px; background: var(--navy-card); margin-bottom: 0.75rem; animation: pulse 1.4s ease-in-out infinite; }
  .skeleton-row { display: flex; gap: 0.5rem; }
  .skeleton-slot { width: 70px; height: 36px; border-radius: 8px; background: var(--navy-card); animation: pulse 1.4s ease-in-out infinite; }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

  /* ── Empty / Error ── */
  .empty-slots { display: flex; flex-direction: column; align-items: center; padding: 3rem; gap: 0.75rem; color: var(--muted); text-align: center; border: 1px dashed var(--border); border-radius: var(--radius); }
  .empty-sub { font-size: 0.8rem; }

  /* ── Modal ── */
  .modal-backdrop { position: fixed; inset: 0; background: rgba(11,23,64,0.85); backdrop-filter: blur(6px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; padding: 1rem; }
  @media (min-width: 600px) { .modal-backdrop { align-items: center; } }
  .modal { background: #111e50; border: 1px solid var(--border); border-radius: var(--radius) var(--radius) 0 0; width: 100%; max-width: 480px; padding: 1.75rem; max-height: 92vh; overflow-y: auto; }
  @media (min-width: 600px) { .modal { border-radius: var(--radius); } }
  .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; }
  .modal-header h2 { font-family: Georgia, serif; font-size: 1.2rem; font-weight: 400; line-height: 1.3; max-width: 85%; }
  .modal-close { background: none; border: none; cursor: pointer; color: var(--muted); padding: 0.2rem; }
  .modal-close:hover { color: var(--text); }

  .modal-form { display: flex; flex-direction: column; gap: 1.25rem; }
  .form-group { display: flex; flex-direction: column; gap: 0.45rem; }
  .form-group label { font-size: 0.78rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .form-group input, .form-group select { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; color: var(--text); padding: 0.7rem 0.9rem; font-size: 0.9rem; outline: none; transition: border-color 0.15s; width: 100%; }
  .form-group input:focus, .form-group select:focus { border-color: var(--violet); }
  .form-group input::placeholder { color: var(--muted); }
  .form-group select option { background: var(--navy); }
  .field-note { font-size: 0.75rem; color: var(--muted); }

  .order-summary { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .summary-row { display: flex; justify-content: space-between; font-size: 0.88rem; }
  .summary-note { font-size: 0.75rem; color: var(--muted); justify-content: flex-start; }

  /* ── Loading / Error pages ── */
  .loading-page, .error-page { min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; color: var(--muted); text-align: center; }
  .spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--violet); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media (max-width: 600px) {
    .hero-inner { flex-direction: column; gap: 1.25rem; }
    .name { font-size: 1.6rem; }
    .avatar, .avatar-placeholder { width: 80px; height: 80px; font-size: 1.8rem; }
  }
`;

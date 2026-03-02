"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Specialist {
  id: string;
  username: string;
  full_name: string;
  specialty: string;
  bio: string;
  photo_url: string | null;
  price_per_session: number;
  currency: string;
  languages: string[];
  years_experience: number;
  cal_username: string;
  is_public: boolean;
}

// ─── Mock data (replace with real Supabase fetch) ─────────────────────────────

const MOCK_SPECIALIST: Specialist = {
  id: "uuid-123",
  username: "albertomartinez",
  full_name: "Dr. Alberto Martínez",
  specialty: "Psicólogo Clínico",
  bio: "Especialista en terapia cognitivo-conductual con enfoque en ansiedad, depresión y manejo del estrés. Mi objetivo es brindarte un espacio seguro y confidencial donde puedas trabajar hacia tu bienestar emocional.",
  photo_url: null,
  price_per_session: 650,
  currency: "MXN",
  languages: ["Español", "Inglés"],
  years_experience: 8,
  cal_username: "alberto-martinez",
  is_public: true,
};

// ─── Booking Modal ─────────────────────────────────────────────────────────────

function BookingModal({
  specialist,
  onClose,
}: {
  specialist: Specialist;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"calendar" | "details" | "paying" | "done">(
    "calendar"
  );
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Simulated available slots — replace with Cal.com API call
  const slots = [
    "Lun 2 Mar — 10:00",
    "Lun 2 Mar — 11:00",
    "Mar 3 Mar — 09:00",
    "Mar 3 Mar — 16:00",
    "Mié 4 Mar — 10:00",
    "Jue 5 Mar — 12:00",
  ];

  async function handlePayment() {
    if (!email || !name || !selectedSlot) {
      setError("Por favor completa todos los campos.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      // Call your existing API route
      const res = await fetch(`/api/appointments/${specialist.id}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_email: email,
          patient_name: name,
          slot: selectedSlot,
          specialist_id: specialist.id,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url; // Stripe Checkout redirect
      } else {
        setError("Error al crear la sesión de pago. Intenta de nuevo.");
      }
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box">
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="modal-label">Reservar consulta</p>
            <h3 className="modal-title">{specialist.full_name}</h3>
          </div>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Step: Calendar */}
        {step === "calendar" && (
          <div className="modal-body">
            <p className="modal-section-label">Elige un horario disponible</p>
            <div className="slots-grid">
              {slots.map((slot) => (
                <button
                  key={slot}
                  className={`slot-btn ${selectedSlot === slot ? "slot-selected" : ""}`}
                  onClick={() => setSelectedSlot(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>
            <div className="modal-price-row">
              <span className="modal-price-label">Costo de la consulta</span>
              <span className="modal-price-value">
                ${specialist.price_per_session.toLocaleString()}{" "}
                {specialist.currency}
              </span>
            </div>
            <button
              className="btn-primary"
              disabled={!selectedSlot}
              onClick={() => setStep("details")}
            >
              Continuar →
            </button>
          </div>
        )}

        {/* Step: Patient details */}
        {step === "details" && (
          <div className="modal-body">
            <p className="modal-section-label">Tus datos</p>
            <div className="selected-slot-badge">📅 {selectedSlot}</div>
            <div className="form-group">
              <label className="form-label">Nombre completo</label>
              <input
                className="form-input"
                type="text"
                placeholder="María López"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                Correo electrónico
                <span className="form-hint">
                  (recibirás el link de la videollamada aquí)
                </span>
              </label>
              <input
                className="form-input"
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setStep("calendar")}
              >
                ← Volver
              </button>
              <button
                className="btn-primary"
                onClick={handlePayment}
                disabled={loading}
              >
                {loading ? "Procesando..." : `Pagar $${specialist.price_per_session.toLocaleString()} ${specialist.currency}`}
              </button>
            </div>
            <p className="modal-disclaimer">
              🔒 Pago seguro con Stripe. Al completar el pago recibirás un
              correo con el link para tu videollamada.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function SpecialistProfilePage() {
  const params = useParams();
  const username = params?.username as string;

  const [specialist, setSpecialist] = useState<Specialist | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    async function fetchSpecialist() {
      // TODO: Replace with real Supabase fetch:
      // const { data } = await supabase
      //   .from('specialists')
      //   .select('*')
      //   .eq('username', username)
      //   .eq('is_public', true)
      //   .single()
      setSpecialist(MOCK_SPECIALIST);
      setLoading(false);
    }
    fetchSpecialist();
  }, [username]);

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
      </div>
    );
  }

  if (!specialist) {
    return (
      <div className="page-not-found">
        <h1>Especialista no encontrado</h1>
        <p>
          El perfil <strong>{username}</strong> no existe o no está disponible.
        </p>
        <a href="https://consultorio24.com/directorio" className="btn-primary">
          Ver directorio
        </a>
      </div>
    );
  }

  const initials = specialist.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <style>{`
        /* ── Reset & base ── */
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        
        body {
          font-family: 'Georgia', serif;
          background: #0B1740;
          color: #F0EDE6;
          min-height: 100vh;
        }

        /* ── CSS Variables ── */
        :root {
          --navy: #0B1740;
          --navy-mid: #132055;
          --navy-card: #1A2A6B;
          --gold: #C9A84C;
          --gold-light: #E2C47A;
          --violet: #5B5EF4;
          --violet-hover: #4547D4;
          --white: #F0EDE6;
          --muted: #8898C4;
          --border: rgba(201, 168, 76, 0.2);
          --radius: 12px;
        }

        /* ── Navbar ── */
        .navbar {
          background: var(--navy);
          border-bottom: 1px solid var(--border);
          padding: 0 24px;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 100;
        }
        .navbar-brand {
          font-size: 20px;
          font-weight: 700;
          color: var(--white);
          text-decoration: none;
          letter-spacing: -0.5px;
        }
        .navbar-link {
          color: var(--muted);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 14px;
          text-decoration: none;
          transition: color 0.2s;
        }
        .navbar-link:hover { color: var(--gold); }

        /* ── Page loading ── */
        .page-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: var(--navy);
        }
        .spinner {
          width: 36px; height: 36px;
          border: 3px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Page not found ── */
        .page-not-found {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 80vh;
          gap: 16px;
          text-align: center;
          padding: 24px;
        }
        .page-not-found h1 { font-size: 28px; color: var(--white); }
        .page-not-found p { color: var(--muted); font-family: sans-serif; }

        /* ── Main layout ── */
        .profile-wrapper {
          max-width: 780px;
          margin: 0 auto;
          padding: 48px 24px 80px;
        }

        /* ── Hero card ── */
        .hero-card {
          background: var(--navy-card);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 40px;
          display: flex;
          gap: 32px;
          align-items: flex-start;
          margin-bottom: 24px;
          animation: fadeUp 0.5s ease both;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* ── Avatar ── */
        .avatar {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          border: 3px solid var(--gold);
          background: var(--navy-mid);
          flex-shrink: 0;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          font-weight: 700;
          color: var(--gold);
        }
        .avatar img { width: 100%; height: 100%; object-fit: cover; }

        /* ── Hero info ── */
        .hero-info { flex: 1; }
        .hero-name {
          font-size: 28px;
          font-weight: 700;
          color: var(--white);
          line-height: 1.2;
          margin-bottom: 4px;
        }
        .hero-specialty {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 14px;
          color: var(--gold);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 16px;
        }
        .hero-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 20px;
        }
        .tag {
          background: rgba(201, 168, 76, 0.12);
          border: 1px solid var(--border);
          color: var(--muted);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 12px;
          padding: 4px 10px;
          border-radius: 20px;
        }
        .hero-price {
          display: flex;
          align-items: baseline;
          gap: 6px;
        }
        .price-amount {
          font-size: 28px;
          font-weight: 700;
          color: var(--white);
        }
        .price-currency {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          color: var(--muted);
        }
        .price-label {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 12px;
          color: var(--muted);
          margin-top: 2px;
        }

        /* ── CTA button ── */
        .cta-wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
          flex-shrink: 0;
        }
        .btn-primary {
          background: var(--violet);
          color: #fff;
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 15px;
          font-weight: 600;
          padding: 14px 28px;
          border-radius: 10px;
          border: none;
          cursor: pointer;
          transition: background 0.2s, transform 0.15s;
          text-decoration: none;
          display: inline-block;
          white-space: nowrap;
        }
        .btn-primary:hover { background: var(--violet-hover); transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .btn-secondary {
          background: transparent;
          color: var(--muted);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 14px;
          padding: 12px 20px;
          border-radius: 10px;
          border: 1px solid var(--border);
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-secondary:hover { color: var(--white); border-color: var(--muted); }
        .video-badge {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 12px;
          color: var(--muted);
          display: flex;
          align-items: center;
          gap: 4px;
        }

        /* ── Bio card ── */
        .bio-card {
          background: var(--navy-card);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 28px 32px;
          margin-bottom: 24px;
          animation: fadeUp 0.5s 0.1s ease both;
        }
        .card-label {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          color: var(--gold);
          margin-bottom: 12px;
        }
        .bio-text {
          font-size: 16px;
          line-height: 1.7;
          color: #C8CEDF;
        }

        /* ── Info grid ── */
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 24px;
          animation: fadeUp 0.5s 0.15s ease both;
        }
        .info-item {
          background: var(--navy-card);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 20px 24px;
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .info-icon { font-size: 22px; }
        .info-content {}
        .info-value {
          font-size: 18px;
          font-weight: 700;
          color: var(--white);
          line-height: 1.2;
        }
        .info-desc {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 12px;
          color: var(--muted);
          margin-top: 2px;
        }

        /* ── Cancellation policy card ── */
        .policy-card {
          background: rgba(201, 168, 76, 0.06);
          border: 1px solid rgba(201, 168, 76, 0.25);
          border-radius: 14px;
          padding: 20px 24px;
          display: flex;
          gap: 14px;
          align-items: flex-start;
          animation: fadeUp 0.5s 0.2s ease both;
        }
        .policy-icon { font-size: 20px; flex-shrink: 0; margin-top: 2px; }
        .policy-title {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          font-weight: 700;
          color: var(--gold-light);
          margin-bottom: 4px;
        }
        .policy-text {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          color: var(--muted);
          line-height: 1.6;
        }

        /* ── Modal ── */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(7, 10, 30, 0.85);
          backdrop-filter: blur(6px);
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal-box {
          background: #14245C;
          border: 1px solid var(--border);
          border-radius: 20px;
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          overflow-y: auto;
          animation: slideUp 0.25s ease;
        }
        @keyframes slideUp {
          from { transform: translateY(24px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 24px 28px 0;
        }
        .modal-label {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          color: var(--gold);
          margin-bottom: 4px;
        }
        .modal-title {
          font-size: 20px;
          font-weight: 700;
          color: var(--white);
        }
        .modal-close {
          background: rgba(255,255,255,0.08);
          border: none;
          color: var(--muted);
          width: 32px; height: 32px;
          border-radius: 50%;
          cursor: pointer;
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
          flex-shrink: 0;
        }
        .modal-close:hover { background: rgba(255,255,255,0.15); color: var(--white); }
        .modal-body { padding: 24px 28px 28px; }
        .modal-section-label {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: var(--muted);
          margin-bottom: 16px;
        }
        
        /* ── Slots grid ── */
        .slots-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 24px;
        }
        .slot-btn {
          background: var(--navy-mid);
          border: 1px solid var(--border);
          color: var(--white);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          padding: 12px 10px;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.15s;
          text-align: center;
        }
        .slot-btn:hover { border-color: var(--gold); color: var(--gold); }
        .slot-selected {
          background: rgba(201, 168, 76, 0.15) !important;
          border-color: var(--gold) !important;
          color: var(--gold-light) !important;
          font-weight: 600;
        }

        /* ── Modal price row ── */
        .modal-price-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: var(--navy-mid);
          border-radius: 10px;
          padding: 14px 18px;
          margin-bottom: 20px;
        }
        .modal-price-label {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          color: var(--muted);
        }
        .modal-price-value {
          font-size: 18px;
          font-weight: 700;
          color: var(--white);
        }

        /* ── Form ── */
        .selected-slot-badge {
          background: rgba(201, 168, 76, 0.12);
          border: 1px solid var(--border);
          color: var(--gold-light);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          padding: 8px 14px;
          border-radius: 8px;
          margin-bottom: 20px;
          display: inline-block;
        }
        .form-group { margin-bottom: 16px; }
        .form-label {
          display: block;
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: var(--white);
          margin-bottom: 6px;
        }
        .form-hint {
          font-weight: 400;
          color: var(--muted);
          margin-left: 6px;
        }
        .form-input {
          width: 100%;
          background: var(--navy-mid);
          border: 1px solid var(--border);
          border-radius: 10px;
          color: var(--white);
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 15px;
          padding: 12px 16px;
          outline: none;
          transition: border-color 0.2s;
        }
        .form-input::placeholder { color: var(--muted); }
        .form-input:focus { border-color: var(--gold); }
        .form-error {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 13px;
          color: #F87171;
          margin-bottom: 12px;
        }
        .modal-actions {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }
        .modal-actions .btn-primary { flex: 1; text-align: center; }
        .modal-disclaimer {
          font-family: 'Helvetica Neue', sans-serif;
          font-size: 12px;
          color: var(--muted);
          line-height: 1.5;
          text-align: center;
        }

        /* ── Responsive ── */
        @media (max-width: 600px) {
          .hero-card {
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 28px 20px;
          }
          .cta-wrap { align-items: center; width: 100%; }
          .btn-primary { width: 100%; text-align: center; }
          .hero-tags { justify-content: center; }
          .hero-price { justify-content: center; flex-direction: column; align-items: center; }
          .info-grid { grid-template-columns: 1fr; }
          .slots-grid { grid-template-columns: 1fr; }
          .modal-actions { flex-direction: column; }
          .bio-card, .policy-card { padding: 20px; }
        }
      `}</style>

      {/* Navbar */}
      <nav className="navbar">
        <a href="https://consultorio24.com" className="navbar-brand">
          Consultorio24
        </a>
        <a href="https://consultorio24.com/directorio" className="navbar-link">
          ← Ver directorio
        </a>
      </nav>

      {/* Profile */}
      <main className="profile-wrapper">
        {/* Hero card */}
        <div className="hero-card">
          {/* Avatar */}
          <div className="avatar">
            {specialist.photo_url ? (
              <img src={specialist.photo_url} alt={specialist.full_name} />
            ) : (
              initials
            )}
          </div>

          {/* Info */}
          <div className="hero-info">
            <h1 className="hero-name">{specialist.full_name}</h1>
            <p className="hero-specialty">{specialist.specialty}</p>
            <div className="hero-tags">
              {specialist.languages.map((lang) => (
                <span key={lang} className="tag">
                  🌐 {lang}
                </span>
              ))}
              <span className="tag">
                🎓 {specialist.years_experience} años de experiencia
              </span>
              <span className="tag">📹 Videollamada</span>
            </div>
            <div className="hero-price">
              <span className="price-amount">
                ${specialist.price_per_session.toLocaleString()}
              </span>
              <span className="price-currency">{specialist.currency}</span>
            </div>
            <p className="price-label">por consulta · 50 min</p>
          </div>

          {/* CTA */}
          <div className="cta-wrap">
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              Reservar consulta
            </button>
            <span className="video-badge">📹 Videollamada incluida</span>
          </div>
        </div>

        {/* Bio */}
        <div className="bio-card">
          <p className="card-label">Acerca del especialista</p>
          <p className="bio-text">{specialist.bio}</p>
        </div>

        {/* Info grid */}
        <div className="info-grid">
          <div className="info-item">
            <span className="info-icon">🎓</span>
            <div className="info-content">
              <p className="info-value">{specialist.years_experience} años</p>
              <p className="info-desc">de experiencia clínica</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">💰</span>
            <div className="info-content">
              <p className="info-value">
                ${specialist.price_per_session.toLocaleString()}{" "}
                {specialist.currency}
              </p>
              <p className="info-desc">por sesión de 50 min</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">🌐</span>
            <div className="info-content">
              <p className="info-value">{specialist.languages.join(", ")}</p>
              <p className="info-desc">idiomas disponibles</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">📹</span>
            <div className="info-content">
              <p className="info-value">100% en línea</p>
              <p className="info-desc">desde cualquier dispositivo</p>
            </div>
          </div>
        </div>

        {/* Cancellation policy */}
        <div className="policy-card">
          <span className="policy-icon">📋</span>
          <div>
            <p className="policy-title">Política de cancelación</p>
            <p className="policy-text">
              Puedes cancelar tu cita sin costo hasta <strong style={{ color: "#E2C47A" }}>6 horas antes</strong> de tu
              consulta. Cancelaciones posteriores a ese plazo serán cobradas en
              su totalidad. El especialista puede emitir reembolsos a su
              discreción.
            </p>
          </div>
        </div>
      </main>

      {/* Booking modal */}
      {showModal && (
        <BookingModal
          specialist={specialist}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}

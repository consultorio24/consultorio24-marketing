"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── Types ───────────────────────────────────────────────────────────────────
type Cita = {
  id: string;
  start_time: string;
  end_time: string;
  doctor_name: string;
  specialty: string;
  status: "upcoming" | "cancelled" | "completed";
  cal_booking_uid?: string;
  daily_room_url?: string;
};

type ViewState = "email" | "otp" | "citas";

// ─── Supabase client (env vars) ───────────────────────────────────────────────
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ─── Helpers ──────────────────────────────────────────────────────────────────
function canCancel(startTime: string): boolean {
  const diff = new Date(startTime).getTime() - Date.now();
  return diff > 6 * 60 * 60 * 1000; // more than 6 hours
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function horasRestantes(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CitaCard({
  cita,
  onCancel,
  cancelling,
}: {
  cita: Cita;
  onCancel: (id: string) => void;
  cancelling: string | null;
}) {
  const cancelable = canCancel(cita.start_time);
  const isCancelling = cancelling === cita.id;

  return (
    <article
      className="cita-card"
      style={{
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
        border: "1px solid rgba(201,168,76,0.2)",
        borderRadius: "16px",
        padding: "28px",
        position: "relative",
        overflow: "hidden",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
      }}
    >
      {/* Gold accent bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "4px",
          height: "100%",
          background: "linear-gradient(180deg, #C9A84C 0%, #f0d080 100%)",
          borderRadius: "4px 0 0 4px",
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: 1, minWidth: "200px" }}>
          {/* Doctor & specialty */}
          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "22px",
              fontWeight: 600,
              color: "#f5f0e8",
              margin: "0 0 4px 0",
            }}
          >
            {cita.doctor_name}
          </p>
          <p
            style={{
              fontSize: "13px",
              color: "#C9A84C",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              margin: "0 0 16px 0",
              fontWeight: 500,
            }}
          >
            {cita.specialty}
          </p>

          {/* Date & time */}
          <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "rgba(245,240,232,0.75)",
                fontSize: "14px",
              }}
            >
              <CalIcon />
              <span style={{ textTransform: "capitalize" }}>
                {formatDate(cita.start_time)}
              </span>
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "rgba(245,240,232,0.75)",
                fontSize: "14px",
              }}
            >
              <ClockIcon />
              {formatTime(cita.start_time)} – {formatTime(cita.end_time)}
            </span>
          </div>
        </div>

        {/* Right side */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "12px",
          }}
        >
          {/* Countdown badge */}
          <div
            style={{
              background: cancelable
                ? "rgba(91,94,244,0.15)"
                : "rgba(201,168,76,0.1)",
              border: `1px solid ${cancelable ? "rgba(91,94,244,0.4)" : "rgba(201,168,76,0.3)"}`,
              borderRadius: "24px",
              padding: "4px 14px",
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: cancelable ? "#8b8ef8" : "#C9A84C",
            }}
          >
            En {horasRestantes(cita.start_time)}
          </div>

          {/* Join / Cancel buttons */}
          <div style={{ display: "flex", gap: "8px" }}>
            {cita.daily_room_url && (
              <a
                href={cita.daily_room_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "linear-gradient(135deg, #5B5EF4, #7b7ef6)",
                  color: "#fff",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  textDecoration: "none",
                  letterSpacing: "0.03em",
                }}
              >
                <VideoIcon />
                Unirse
              </a>
            )}
            {cancelable && (
              <button
                onClick={() => onCancel(cita.id)}
                disabled={isCancelling}
                style={{
                  background: "transparent",
                  border: "1px solid rgba(239,68,68,0.4)",
                  color: "#f87171",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: isCancelling ? "not-allowed" : "pointer",
                  opacity: isCancelling ? 0.6 : 1,
                  letterSpacing: "0.03em",
                  transition: "background 0.15s",
                }}
              >
                {isCancelling ? "Cancelando…" : "Cancelar"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────
function CalIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function VideoIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </svg>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function MisCitasPage() {
  const [view, setView] = useState<ViewState>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [citas, setCitas] = useState<Cita[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // ── Auth ────────────────────────────────────────────────────────────────────
  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email });
    setLoading(false);
    if (error) {
      setError("No pudimos enviar el código. Verifica tu email e intenta de nuevo.");
    } else {
      setView("otp");
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "email",
    });
    setLoading(false);
    if (error) {
      setError("Código incorrecto o expirado. Solicita uno nuevo.");
    } else {
      setView("citas");
      fetchCitas();
    }
  }

  // ── Data ────────────────────────────────────────────────────────────────────
  async function fetchCitas() {
    setLoading(true);
    setError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Sesión expirada. Ingresa de nuevo.");
      setView("email");
      setLoading(false);
      return;
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("appointments")
      .select(
        "id, start_time, end_time, doctor_name, specialty, status, cal_booking_uid, daily_room_url"
      )
      .eq("patient_id", user.id)
      .eq("status", "upcoming")
      .gte("start_time", now)
      .order("start_time", { ascending: true });

    setLoading(false);
    if (error) {
      setError("No pudimos cargar tus citas. Intenta de nuevo.");
    } else {
      setCitas(data ?? []);
    }
  }

  // ── Cancel ──────────────────────────────────────────────────────────────────
  async function handleCancel(id: string) {
    if (!canCancel(citas.find((c) => c.id === id)!.start_time)) return;
    setCancelling(id);
    setError(null);

    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", id);

    if (error) {
      setError("No se pudo cancelar la cita. Intenta de nuevo.");
    } else {
      setCitas((prev) => prev.filter((c) => c.id !== id));
      setSuccessMsg("Cita cancelada exitosamente.");
      setTimeout(() => setSuccessMsg(null), 4000);
    }
    setCancelling(null);
  }

  // ── Styles ──────────────────────────────────────────────────────────────────
  const pageStyle: React.CSSProperties = {
    minHeight: "100vh",
    background: "#0B1740",
    backgroundImage: `
      radial-gradient(ellipse 80% 60% at 50% -10%, rgba(91,94,244,0.18) 0%, transparent 70%),
      radial-gradient(ellipse 40% 40% at 90% 90%, rgba(201,168,76,0.08) 0%, transparent 60%)
    `,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    padding: "48px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  };

  const cardStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.04)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(201,168,76,0.15)",
    borderRadius: "24px",
    padding: "48px 40px",
    width: "100%",
    maxWidth: "480px",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(201,168,76,0.25)",
    borderRadius: "10px",
    padding: "14px 18px",
    color: "#f5f0e8",
    fontSize: "16px",
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
    fontFamily: "'DM Sans', system-ui, sans-serif",
  };

  const btnPrimary: React.CSSProperties = {
    width: "100%",
    background: "linear-gradient(135deg, #C9A84C 0%, #e0bf72 100%)",
    color: "#0B1740",
    border: "none",
    borderRadius: "10px",
    padding: "15px",
    fontSize: "15px",
    fontWeight: 700,
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.7 : 1,
    letterSpacing: "0.04em",
    transition: "opacity 0.15s, transform 0.1s",
    fontFamily: "'DM Sans', system-ui, sans-serif",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "rgba(201,168,76,0.8)",
    marginBottom: "8px",
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@400;500;600;700&display=swap');
        
        * { box-sizing: border-box; }
        
        input::placeholder { color: rgba(245,240,232,0.3); }
        input:focus { border-color: rgba(201,168,76,0.6) !important; }
        
        .cita-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.3);
        }
        
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.5s ease forwards; }
        
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>

      <div style={pageStyle}>
        {/* ── Logo ── */}
        <div
          style={{
            marginBottom: "48px",
            textAlign: "center",
          }}
          className="fade-up"
        >
          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "32px",
              fontWeight: 700,
              color: "#f5f0e8",
              margin: 0,
              letterSpacing: "-0.01em",
            }}
          >
            Consultorio
            <span style={{ color: "#C9A84C" }}>24</span>
          </p>
          <p
            style={{
              fontSize: "12px",
              letterSpacing: "0.2em",
              color: "rgba(245,240,232,0.4)",
              margin: "4px 0 0",
              textTransform: "uppercase",
            }}
          >
            Atención médica · 24 horas
          </p>
        </div>

        {/* ── EMAIL VIEW ── */}
        {view === "email" && (
          <div style={cardStyle} className="fade-up">
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "28px",
                fontWeight: 600,
                color: "#f5f0e8",
                margin: "0 0 8px",
              }}
            >
              Mis citas
            </h1>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(245,240,232,0.55)",
                margin: "0 0 32px",
                lineHeight: 1.6,
              }}
            >
              Ingresa tu correo para ver y gestionar tus próximas consultas.
            </p>

            <form onSubmit={handleSendOtp}>
              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Correo electrónico</label>
                <input
                  style={inputStyle}
                  type="email"
                  placeholder="nombre@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {error && (
                <p
                  style={{
                    color: "#f87171",
                    fontSize: "13px",
                    margin: "0 0 16px",
                    padding: "10px 14px",
                    background: "rgba(239,68,68,0.1)",
                    borderRadius: "8px",
                    border: "1px solid rgba(239,68,68,0.2)",
                  }}
                >
                  {error}
                </p>
              )}

              <button type="submit" style={btnPrimary} disabled={loading}>
                {loading ? "Enviando código…" : "Continuar →"}
              </button>
            </form>
          </div>
        )}

        {/* ── OTP VIEW ── */}
        {view === "otp" && (
          <div style={cardStyle} className="fade-up">
            <button
              onClick={() => setView("email")}
              style={{
                background: "none",
                border: "none",
                color: "rgba(245,240,232,0.4)",
                cursor: "pointer",
                fontSize: "13px",
                padding: "0 0 24px",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontFamily: "'DM Sans', system-ui, sans-serif",
              }}
            >
              ← Cambiar email
            </button>

            <h1
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "28px",
                fontWeight: 600,
                color: "#f5f0e8",
                margin: "0 0 8px",
              }}
            >
              Revisa tu correo
            </h1>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(245,240,232,0.55)",
                margin: "0 0 4px",
                lineHeight: 1.6,
              }}
            >
              Enviamos un código de acceso a
            </p>
            <p
              style={{
                fontSize: "15px",
                fontWeight: 600,
                color: "#C9A84C",
                margin: "0 0 28px",
              }}
            >
              {email}
            </p>

            <form onSubmit={handleVerifyOtp}>
              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Código de verificación</label>
                <input
                  style={{ ...inputStyle, letterSpacing: "0.3em", fontSize: "24px", textAlign: "center" }}
                  type="text"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  maxLength={6}
                  inputMode="numeric"
                  autoFocus
                  required
                />
              </div>

              {error && (
                <p
                  style={{
                    color: "#f87171",
                    fontSize: "13px",
                    margin: "0 0 16px",
                    padding: "10px 14px",
                    background: "rgba(239,68,68,0.1)",
                    borderRadius: "8px",
                    border: "1px solid rgba(239,68,68,0.2)",
                  }}
                >
                  {error}
                </p>
              )}

              <button type="submit" style={btnPrimary} disabled={loading}>
                {loading ? "Verificando…" : "Ver mis citas →"}
              </button>
            </form>

            <p
              style={{
                textAlign: "center",
                fontSize: "12px",
                color: "rgba(245,240,232,0.3)",
                margin: "20px 0 0",
              }}
            >
              El código expira en 10 minutos
            </p>
          </div>
        )}

        {/* ── CITAS VIEW ── */}
        {view === "citas" && (
          <div
            style={{ width: "100%", maxWidth: "680px" }}
            className="fade-up"
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                marginBottom: "28px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                <h1
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "36px",
                    fontWeight: 600,
                    color: "#f5f0e8",
                    margin: "0 0 4px",
                  }}
                >
                  Mis citas
                </h1>
                <p
                  style={{
                    fontSize: "13px",
                    color: "rgba(245,240,232,0.4)",
                    margin: 0,
                  }}
                >
                  {email}
                </p>
              </div>
              <button
                onClick={() => {
                  supabase.auth.signOut();
                  setView("email");
                  setEmail("");
                  setCitas([]);
                }}
                style={{
                  background: "transparent",
                  border: "1px solid rgba(245,240,232,0.1)",
                  color: "rgba(245,240,232,0.4)",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "12px",
                  cursor: "pointer",
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  letterSpacing: "0.05em",
                }}
              >
                Cerrar sesión
              </button>
            </div>

            {/* Success toast */}
            {successMsg && (
              <div
                style={{
                  background: "rgba(52,211,153,0.1)",
                  border: "1px solid rgba(52,211,153,0.3)",
                  borderRadius: "10px",
                  padding: "12px 18px",
                  color: "#6ee7b7",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "20px",
                }}
              >
                ✓ {successMsg}
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div
                style={{
                  textAlign: "center",
                  padding: "60px 0",
                  color: "rgba(245,240,232,0.3)",
                }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#C9A84C",
                    display: "inline-block",
                    animation: "pulse-dot 1s ease-in-out infinite",
                  }}
                />
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div
                style={{
                  color: "#f87171",
                  fontSize: "13px",
                  padding: "14px 18px",
                  background: "rgba(239,68,68,0.08)",
                  borderRadius: "10px",
                  border: "1px solid rgba(239,68,68,0.2)",
                  marginBottom: "20px",
                }}
              >
                {error}
              </div>
            )}

            {/* Empty state */}
            {!loading && citas.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "80px 40px",
                  background: "rgba(255,255,255,0.02)",
                  border: "1px dashed rgba(201,168,76,0.15)",
                  borderRadius: "20px",
                }}
              >
                <div
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "48px",
                    marginBottom: "12px",
                    opacity: 0.3,
                  }}
                >
                  🩺
                </div>
                <p
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "22px",
                    color: "rgba(245,240,232,0.5)",
                    margin: "0 0 8px",
                  }}
                >
                  Sin citas próximas
                </p>
                <p
                  style={{
                    fontSize: "13px",
                    color: "rgba(245,240,232,0.25)",
                    margin: 0,
                  }}
                >
                  Cuando agendes una consulta, aparecerá aquí.
                </p>
              </div>
            )}

            {/* Citas list */}
            {!loading && citas.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {citas.map((cita, i) => (
                  <div
                    key={cita.id}
                    style={{
                      animation: `fadeUp 0.4s ease ${i * 0.08}s both`,
                    }}
                  >
                    <CitaCard
                      cita={cita}
                      onCancel={handleCancel}
                      cancelling={cancelling}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Cancellation policy note */}
            {!loading && citas.length > 0 && (
              <p
                style={{
                  textAlign: "center",
                  fontSize: "11px",
                  color: "rgba(245,240,232,0.2)",
                  margin: "28px 0 0",
                  lineHeight: 1.6,
                }}
              >
                Las cancelaciones solo están disponibles con más de 6 horas de anticipación.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

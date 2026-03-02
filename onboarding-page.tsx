"use client";

import { useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── Supabase ─────────────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ─── Types ────────────────────────────────────────────────────────────────────
type Step = 1 | 2 | 3;

type FormData = {
  // Paso 1
  nombre: string;
  apellido: string;
  email: string;
  especialidad: string;
  cedula: string;
  // Paso 2
  foto: File | null;
  fotoPreview: string;
  bio: string;
  precio: string;
  idiomas: string[];
  experiencia: string;
  // Paso 3
  cal_username: string;
  stripe_connected: boolean;
};

const ESPECIALIDADES = [
  "Médico General",
  "Psicología",
  "Terapia",
  "Nutriología",
  "Dermatología",
  "Cardiología",
  "Pediatría",
  "Ginecología",
  "Neurología",
  "Otro",
];

const IDIOMAS_OPTS = ["Español", "Inglés", "Francés", "Portugués", "Alemán"];

// ─── Shared styles ────────────────────────────────────────────────────────────
const C = {
  navy: "#0B1740",
  gold: "#C9A84C",
  violet: "#5B5EF4",
  text: "#F0EDE6",
  serif: "'Cormorant Garamond', Georgia, serif",
  sans: "'Helvetica Neue', Helvetica, Arial, sans-serif",
};

// ─── Icons ────────────────────────────────────────────────────────────────────
function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function StarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
function LinkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
function CameraIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}
function StripeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M13.976 9.15c-2.172-.806-3.361-1.501-3.361-2.419 0-.805.882-1.326 2.245-1.326 2.033 0 3.308.765 3.308.765l.892-2.678S15.493 3 12.52 3C9.596 3 7.38 4.754 7.38 7.24c0 2.27 1.713 3.543 4.29 4.436 2.014.698 2.858 1.407 2.858 2.308 0 .907-.86 1.452-2.281 1.452-2.103 0-3.725-.996-3.725-.996l-.847 2.698S9.203 18 12.52 18c3.063 0 5.276-1.597 5.276-4.298 0-2.214-1.47-3.469-3.82-4.552z" />
    </svg>
  );
}

// ─── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: Step }) {
  const steps = [
    { n: 1 as Step, label: "Datos personales", icon: <UserIcon /> },
    { n: 2 as Step, label: "Perfil público", icon: <StarIcon /> },
    { n: 3 as Step, label: "Disponibilidad y pago", icon: <LinkIcon /> },
  ];

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0", marginBottom: "48px", width: "100%" }}>
      {steps.map((s, i) => (
        <div key={s.n} style={{ display: "flex", alignItems: "center", flex: i < 2 ? 1 : "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: current > s.n
                  ? "linear-gradient(135deg, #C9A84C, #e0bf72)"
                  : current === s.n
                  ? "linear-gradient(135deg, #5B5EF4, #7b7ef6)"
                  : "rgba(255,255,255,0.06)",
                border: current < s.n ? "1px solid rgba(255,255,255,0.1)" : "none",
                color: current >= s.n ? (current > s.n ? C.navy : "#fff") : "rgba(240,237,230,0.3)",
                transition: "all 0.3s ease",
                fontSize: "14px",
                fontWeight: 700,
              }}
            >
              {current > s.n ? <CheckIcon size={18} /> : s.n}
            </div>
            <span
              style={{
                fontSize: "11px",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: current === s.n ? C.gold : "rgba(240,237,230,0.3)",
                fontWeight: current === s.n ? 600 : 400,
                whiteSpace: "nowrap",
                fontFamily: C.sans,
              }}
            >
              {s.label}
            </span>
          </div>
          {i < 2 && (
            <div
              style={{
                flex: 1,
                height: "1px",
                background: current > s.n
                  ? "linear-gradient(90deg, #C9A84C, rgba(201,168,76,0.3))"
                  : "rgba(255,255,255,0.08)",
                margin: "0 8px",
                marginBottom: "28px",
                transition: "background 0.3s ease",
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Input components ─────────────────────────────────────────────────────────
function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label
        style={{
          display: "block",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "rgba(201,168,76,0.8)",
          marginBottom: "8px",
          fontFamily: C.sans,
        }}
      >
        {label}
      </label>
      {children}
      {hint && (
        <p style={{ fontSize: "11px", color: "rgba(240,237,230,0.3)", margin: "6px 0 0", fontFamily: C.sans }}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  prefix,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  prefix?: string;
}) {
  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(201,168,76,0.2)",
    borderRadius: "10px",
    padding: prefix ? "13px 16px 13px 40px" : "13px 16px",
    color: C.text,
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: C.sans,
    transition: "border-color 0.2s",
  };

  if (prefix) {
    return (
      <div style={{ position: "relative" }}>
        <span
          style={{
            position: "absolute",
            left: "14px",
            top: "50%",
            transform: "translateY(-50%)",
            color: C.gold,
            fontWeight: 600,
            fontSize: "15px",
            fontFamily: C.sans,
          }}
        >
          {prefix}
        </span>
        <input style={inputStyle} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      </div>
    );
  }

  return (
    <input style={inputStyle} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: "100%",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(201,168,76,0.2)",
        borderRadius: "10px",
        padding: "13px 16px",
        color: value ? C.text : "rgba(240,237,230,0.3)",
        fontSize: "15px",
        outline: "none",
        boxSizing: "border-box",
        fontFamily: C.sans,
        cursor: "pointer",
        appearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(201,168,76,0.6)' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 14px center",
      }}
    >
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o} style={{ background: "#0B1740" }}>
          {o}
        </option>
      ))}
    </select>
  );
}

function Textarea({
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      style={{
        width: "100%",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(201,168,76,0.2)",
        borderRadius: "10px",
        padding: "13px 16px",
        color: C.text,
        fontSize: "15px",
        outline: "none",
        boxSizing: "border-box",
        fontFamily: C.sans,
        resize: "vertical",
        lineHeight: 1.6,
      }}
    />
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormData>({
    nombre: "",
    apellido: "",
    email: "",
    especialidad: "",
    cedula: "",
    foto: null,
    fotoPreview: "",
    bio: "",
    precio: "",
    idiomas: [],
    experiencia: "",
    cal_username: "",
    stripe_connected: false,
  });

  function set<K extends keyof FormData>(key: K, val: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  function toggleIdioma(idioma: string) {
    set(
      "idiomas",
      form.idiomas.includes(idioma)
        ? form.idiomas.filter((i) => i !== idioma)
        : [...form.idiomas, idioma]
    );
  }

  function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    set("foto", file);
    const reader = new FileReader();
    reader.onload = (ev) => set("fotoPreview", ev.target?.result as string);
    reader.readAsDataURL(file);
  }

  // ── Validation ───────────────────────────────────────────────────────────────
  function validateStep(): string | null {
    if (step === 1) {
      if (!form.nombre.trim()) return "El nombre es requerido.";
      if (!form.apellido.trim()) return "El apellido es requerido.";
      if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return "Email inválido.";
      if (!form.especialidad) return "Selecciona una especialidad.";
      if (!form.cedula.trim()) return "La cédula profesional es requerida.";
    }
    if (step === 2) {
      if (!form.bio.trim() || form.bio.length < 50) return "La bio debe tener al menos 50 caracteres.";
      if (!form.precio || isNaN(Number(form.precio)) || Number(form.precio) <= 0)
        return "Ingresa un precio válido.";
      if (form.idiomas.length === 0) return "Selecciona al menos un idioma.";
      if (!form.experiencia) return "Los años de experiencia son requeridos.";
    }
    if (step === 3) {
      if (!form.cal_username.trim()) return "El username de Cal.com es requerido.";
    }
    return null;
  }

  function handleNext() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError(null);
    setStep((s) => (s + 1) as Step);
  }

  async function handleSubmit() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setLoading(true);
    setError(null);

    // TODO: subir foto a Supabase Storage si existe
    // const { data: fotoUrl } = form.foto
    //   ? await supabase.storage.from('specialists').upload(`${form.email}/foto`, form.foto)
    //   : { data: null };

    // TODO: conectar Supabase — insertar en tabla `specialists`
    // const { error } = await supabase.from("specialists").insert({
    //   nombre: form.nombre,
    //   apellido: form.apellido,
    //   email: form.email,
    //   especialidad: form.especialidad,
    //   cedula: form.cedula,
    //   bio: form.bio,
    //   precio: Number(form.precio),
    //   idiomas: form.idiomas,
    //   experiencia: Number(form.experiencia),
    //   cal_username: form.cal_username,
    //   is_public: false,        // pendiente aprobación admin
    //   stripe_account_id: null, // se llena al completar OAuth
    // });

    // Simular delay de red
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setSubmitted(true);
  }

  // ── Stripe Connect OAuth ──────────────────────────────────────────────────────
  function handleStripeConnect() {
    // TODO: redirigir a Stripe Connect OAuth
    // const url = `https://connect.stripe.com/oauth/authorize?response_type=code&client_id=${process.env.NEXT_PUBLIC_STRIPE_CLIENT_ID}&scope=read_write&redirect_uri=https://app.consultorio24.com/api/stripe/callback`;
    // window.location.href = url;
    set("stripe_connected", true); // mock
  }

  // ─── Styles ────────────────────────────────────────────────────────────────
  const btnPrimary: React.CSSProperties = {
    background: "linear-gradient(135deg, #C9A84C 0%, #e0bf72 100%)",
    color: C.navy,
    border: "none",
    borderRadius: "10px",
    padding: "14px 32px",
    fontSize: "14px",
    fontWeight: 700,
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.7 : 1,
    letterSpacing: "0.06em",
    textTransform: "uppercase" as const,
    fontFamily: C.sans,
    transition: "opacity 0.15s, transform 0.1s",
  };

  const btnSecondary: React.CSSProperties = {
    background: "transparent",
    border: "1px solid rgba(240,237,230,0.15)",
    color: "rgba(240,237,230,0.5)",
    borderRadius: "10px",
    padding: "14px 24px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: "0.04em",
    fontFamily: C.sans,
  };

  // ─── Submitted state ──────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div style={{ minHeight: "100vh", background: C.navy, backgroundImage: "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(91,94,244,0.18) 0%, transparent 70%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&display=swap');`}</style>
        <div style={{ textAlign: "center", maxWidth: "480px" }}>
          <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, #C9A84C, #e0bf72)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 28px", fontSize: "32px" }}>
            ✓
          </div>
          <h1 style={{ fontFamily: C.serif, fontSize: "36px", fontWeight: 600, color: C.text, margin: "0 0 16px" }}>
            ¡Solicitud enviada!
          </h1>
          <p style={{ fontSize: "15px", color: "rgba(240,237,230,0.55)", lineHeight: 1.7, margin: "0 0 8px", fontFamily: C.sans }}>
            Revisaremos tu cédula profesional y activaremos tu perfil en las próximas <strong style={{ color: C.gold }}>24–48 horas</strong>.
          </p>
          <p style={{ fontSize: "13px", color: "rgba(240,237,230,0.3)", fontFamily: C.sans }}>
            Te notificaremos a <span style={{ color: C.gold }}>{form.email}</span> cuando tu cuenta esté lista.
          </p>
        </div>
      </div>
    );
  }

  // ─── Main render ─────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&display=swap');
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: rgba(240,237,230,0.25); }
        input:focus, textarea:focus, select:focus {
          border-color: rgba(201,168,76,0.5) !important;
          box-shadow: 0 0 0 3px rgba(201,168,76,0.08);
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.45s ease forwards; }
        .btn-primary:hover { transform: translateY(-1px); opacity: 0.92; }
        .idioma-chip:hover { border-color: rgba(201,168,76,0.5) !important; }
        .connect-btn:hover { opacity: 0.85; }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          background: C.navy,
          backgroundImage: `
            radial-gradient(ellipse 80% 60% at 50% -10%, rgba(91,94,244,0.18) 0%, transparent 70%),
            radial-gradient(ellipse 40% 40% at 90% 90%, rgba(201,168,76,0.08) 0%, transparent 60%)
          `,
          padding: "48px 20px 80px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontFamily: C.sans,
        }}
      >
        {/* Logo */}
        <div style={{ marginBottom: "48px", textAlign: "center" }} className="fade-up">
          <a href="/" style={{ textDecoration: "none" }}>
            <p style={{ fontFamily: C.serif, fontSize: "30px", fontWeight: 700, color: C.text, margin: 0 }}>
              Consultorio<span style={{ color: C.gold }}>24</span>
            </p>
            <p style={{ fontSize: "11px", letterSpacing: "0.2em", color: "rgba(240,237,230,0.35)", margin: "4px 0 0", textTransform: "uppercase" }}>
              Únete como especialista
            </p>
          </a>
        </div>

        {/* Card */}
        <div
          className="fade-up"
          style={{
            background: "rgba(255,255,255,0.03)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(201,168,76,0.12)",
            borderRadius: "24px",
            padding: "48px 40px",
            width: "100%",
            maxWidth: "560px",
          }}
        >
          <StepIndicator current={step} />

          {/* ── PASO 1 ── */}
          {step === 1 && (
            <div>
              <h2 style={{ fontFamily: C.serif, fontSize: "28px", fontWeight: 600, color: C.text, margin: "0 0 6px" }}>
                Datos personales
              </h2>
              <p style={{ fontSize: "14px", color: "rgba(240,237,230,0.45)", margin: "0 0 32px", lineHeight: 1.6 }}>
                Esta información será verificada antes de publicar tu perfil.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                <Field label="Nombre">
                  <Input value={form.nombre} onChange={(v) => set("nombre", v)} placeholder="Ana" />
                </Field>
                <Field label="Apellido">
                  <Input value={form.apellido} onChange={(v) => set("apellido", v)} placeholder="García" />
                </Field>
              </div>

              <Field label="Correo electrónico">
                <Input value={form.email} onChange={(v) => set("email", v)} type="email" placeholder="ana@correo.com" />
              </Field>

              <Field label="Especialidad">
                <Select
                  value={form.especialidad}
                  onChange={(v) => set("especialidad", v)}
                  options={ESPECIALIDADES}
                  placeholder="Selecciona tu especialidad"
                />
              </Field>

              <Field
                label="Cédula profesional"
                hint="Tu cédula será verificada en la SEP. No se mostrará públicamente."
              >
                <Input value={form.cedula} onChange={(v) => set("cedula", v)} placeholder="1234567" />
              </Field>
            </div>
          )}

          {/* ── PASO 2 ── */}
          {step === 2 && (
            <div>
              <h2 style={{ fontFamily: C.serif, fontSize: "28px", fontWeight: 600, color: C.text, margin: "0 0 6px" }}>
                Tu perfil público
              </h2>
              <p style={{ fontSize: "14px", color: "rgba(240,237,230,0.45)", margin: "0 0 32px", lineHeight: 1.6 }}>
                Esto es lo que verán los pacientes al visitar tu perfil.
              </p>

              {/* Foto */}
              <Field label="Foto de perfil">
                <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      width: "80px",
                      height: "80px",
                      borderRadius: "50%",
                      background: form.fotoPreview ? "transparent" : "rgba(255,255,255,0.05)",
                      border: "2px dashed rgba(201,168,76,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    {form.fotoPreview ? (
                      <img src={form.fotoPreview} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <span style={{ color: "rgba(201,168,76,0.4)" }}><CameraIcon /></span>
                    )}
                  </div>
                  <div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      style={{ ...btnSecondary, padding: "9px 18px", fontSize: "13px" }}
                    >
                      {form.fotoPreview ? "Cambiar foto" : "Subir foto"}
                    </button>
                    <p style={{ fontSize: "11px", color: "rgba(240,237,230,0.25)", margin: "6px 0 0", fontFamily: C.sans }}>
                      JPG o PNG. Máx 2MB.
                    </p>
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFoto} style={{ display: "none" }} />
              </Field>

              <Field label="Bio profesional" hint={`${form.bio.length} / mín. 50 caracteres`}>
                <Textarea
                  value={form.bio}
                  onChange={(v) => set("bio", v)}
                  placeholder="Describe tu experiencia, enfoque terapéutico y en qué puedes ayudar a tus pacientes…"
                  rows={5}
                />
              </Field>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                <Field label="Precio por sesión (MXN)">
                  <Input value={form.precio} onChange={(v) => set("precio", v)} type="number" placeholder="800" prefix="$" />
                </Field>
                <Field label="Años de experiencia">
                  <Input value={form.experiencia} onChange={(v) => set("experiencia", v)} type="number" placeholder="5" />
                </Field>
              </div>

              <Field label="Idiomas">
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {IDIOMAS_OPTS.map((idioma) => {
                    const active = form.idiomas.includes(idioma);
                    return (
                      <button
                        key={idioma}
                        className="idioma-chip"
                        onClick={() => toggleIdioma(idioma)}
                        style={{
                          background: active ? "rgba(201,168,76,0.15)" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${active ? "rgba(201,168,76,0.5)" : "rgba(255,255,255,0.1)"}`,
                          borderRadius: "24px",
                          padding: "7px 16px",
                          fontSize: "13px",
                          fontWeight: active ? 600 : 400,
                          color: active ? C.gold : "rgba(240,237,230,0.5)",
                          cursor: "pointer",
                          transition: "all 0.15s",
                          fontFamily: C.sans,
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        {active && <CheckIcon size={12} />}
                        {idioma}
                      </button>
                    );
                  })}
                </div>
              </Field>
            </div>
          )}

          {/* ── PASO 3 ── */}
          {step === 3 && (
            <div>
              <h2 style={{ fontFamily: C.serif, fontSize: "28px", fontWeight: 600, color: C.text, margin: "0 0 6px" }}>
                Disponibilidad y pagos
              </h2>
              <p style={{ fontSize: "14px", color: "rgba(240,237,230,0.45)", margin: "0 0 32px", lineHeight: 1.6 }}>
                Conecta tus herramientas para empezar a recibir consultas.
              </p>

              {/* Cal.com */}
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(201,168,76,0.15)",
                  borderRadius: "14px",
                  padding: "24px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>
                    📅
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 600, color: C.text, fontSize: "15px", fontFamily: C.sans }}>
                      Cal.com
                    </p>
                    <p style={{ margin: 0, fontSize: "12px", color: "rgba(240,237,230,0.35)", fontFamily: C.sans }}>
                      Define tu disponibilidad y horarios
                    </p>
                  </div>
                </div>
                <Field label="Tu username en Cal.com" hint="Ej: cal.com/ana-garcia → ingresa 'ana-garcia'">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "13px", color: "rgba(240,237,230,0.3)", whiteSpace: "nowrap", fontFamily: C.sans }}>
                      cal.com/
                    </span>
                    <Input value={form.cal_username} onChange={(v) => set("cal_username", v)} placeholder="ana-garcia" />
                  </div>
                </Field>
                <p style={{ fontSize: "11px", color: "rgba(240,237,230,0.25)", margin: 0, fontFamily: C.sans }}>
                  ¿Aún no tienes cuenta?{" "}
                  <a href="https://cal.com/signup" target="_blank" rel="noopener noreferrer" style={{ color: C.gold, textDecoration: "none" }}>
                    Crea una gratis →
                  </a>
                </p>
              </div>

              {/* Stripe Connect */}
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: `1px solid ${form.stripe_connected ? "rgba(52,211,153,0.3)" : "rgba(201,168,76,0.15)"}`,
                  borderRadius: "14px",
                  padding: "24px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: "#635BFF", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                      <StripeIcon />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, color: C.text, fontSize: "15px", fontFamily: C.sans }}>
                        Stripe Connect
                      </p>
                      <p style={{ margin: 0, fontSize: "12px", color: "rgba(240,237,230,0.35)", fontFamily: C.sans }}>
                        Recibe pagos directamente en tu cuenta
                      </p>
                    </div>
                  </div>
                  {form.stripe_connected ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#6ee7b7", fontSize: "13px", fontWeight: 600, fontFamily: C.sans }}>
                      <CheckIcon size={14} />
                      Conectado
                    </div>
                  ) : (
                    <button
                      className="connect-btn"
                      onClick={handleStripeConnect}
                      style={{
                        background: "#635BFF",
                        color: "#fff",
                        border: "none",
                        borderRadius: "8px",
                        padding: "9px 18px",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                        letterSpacing: "0.03em",
                        fontFamily: C.sans,
                        transition: "opacity 0.15s",
                      }}
                    >
                      Conectar Stripe →
                    </button>
                  )}
                </div>
              </div>

              {/* Comisión */}
              <div
                style={{
                  background: "rgba(201,168,76,0.06)",
                  border: "1px solid rgba(201,168,76,0.15)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                }}
              >
                <p style={{ margin: "0 0 4px", fontSize: "12px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.gold, fontWeight: 600, fontFamily: C.sans }}>
                  Comisión de la plataforma
                </p>
                <p style={{ margin: 0, fontSize: "14px", color: "rgba(240,237,230,0.6)", lineHeight: 1.6, fontFamily: C.sans }}>
                  <strong style={{ color: C.text }}>5%</strong> por consulta completada.
                  Baja a <strong style={{ color: C.text }}>4.3%</strong> al alcanzar 20 consultas/mes.
                  Sin cargos fijos ni suscripciones.
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                color: "#f87171",
                fontSize: "13px",
                padding: "11px 16px",
                background: "rgba(239,68,68,0.08)",
                borderRadius: "8px",
                border: "1px solid rgba(239,68,68,0.2)",
                margin: "20px 0 0",
                fontFamily: C.sans,
              }}
            >
              {error}
            </div>
          )}

          {/* Navigation */}
          <div
            style={{
              display: "flex",
              justifyContent: step > 1 ? "space-between" : "flex-end",
              alignItems: "center",
              marginTop: "32px",
              gap: "12px",
            }}
          >
            {step > 1 && (
              <button
                style={btnSecondary}
                onClick={() => { setError(null); setStep((s) => (s - 1) as Step); }}
              >
                ← Atrás
              </button>
            )}
            {step < 3 ? (
              <button className="btn-primary" style={btnPrimary} onClick={handleNext}>
                Siguiente →
              </button>
            ) : (
              <button
                className="btn-primary"
                style={btnPrimary}
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Enviando…" : "Enviar solicitud →"}
              </button>
            )}
          </div>

          {/* Step counter */}
          <p style={{ textAlign: "center", fontSize: "11px", color: "rgba(240,237,230,0.2)", margin: "20px 0 0", fontFamily: C.sans }}>
            Paso {step} de 3
          </p>
        </div>
      </div>
    </>
  );
}

"use client";

import { useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OnboardingData {
  // Step 1 — Personal
  full_name: string;
  email: string;
  specialty: string;
  years_experience: string;
  languages: string[];
  // Step 2 — Profile
  bio: string;
  photo_url: string;
  cal_username: string;
  // Step 3 — Pricing
  price_per_session: string;
  currency: string;
}

const SPECIALTIES = [
  "Psicología", "Psiquiatría", "Medicina General", "Nutrición", "Dermatología",
  "Ginecología", "Pediatría", "Cardiología", "Endocrinología", "Neurología",
  "Oncología", "Urología", "Oftalmología", "Otorrinolaringología", "Traumatología",
];

const LANGUAGES = ["Español", "Inglés", "Francés", "Portugués", "Alemán", "Italiano"];

const EMPTY: OnboardingData = {
  full_name: "", email: "", specialty: "", years_experience: "", languages: ["Español"],
  bio: "", photo_url: "", cal_username: "",
  price_per_session: "", currency: "MXN",
};

// ─── Step Indicator ───────────────────────────────────────────────────────────

function Steps({ current }: { current: number }) {
  const steps = ["Datos personales", "Perfil", "Precio", "Pagos"];
  return (
    <div className="steps">
      {steps.map((label, i) => (
        <div key={i} className={`step ${i + 1 === current ? "active" : i + 1 < current ? "done" : ""}`}>
          <div className="step-dot">
            {i + 1 < current ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
            ) : (
              <span>{i + 1}</span>
            )}
          </div>
          <span className="step-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Step 1: Personal Info ────────────────────────────────────────────────────

function Step1({
  data, onChange, onNext,
}: {
  data: OnboardingData;
  onChange: (k: keyof OnboardingData, v: string | string[]) => void;
  onNext: () => void;
}) {
  function toggleLanguage(lang: string) {
    const current = data.languages;
    if (current.includes(lang)) {
      if (current.length === 1) return; // must have at least 1
      onChange("languages", current.filter((l) => l !== lang));
    } else {
      onChange("languages", [...current, lang]);
    }
  }

  return (
    <div className="step-content">
      <h2 className="step-title">Cuéntanos sobre ti</h2>
      <p className="step-sub">Esta información aparecerá en tu perfil público.</p>

      <div className="form-grid">
        <div className="form-group span-2">
          <label>Nombre completo *</label>
          <input type="text" value={data.full_name} onChange={(e) => onChange("full_name", e.target.value)} placeholder="Dra. María García" required />
        </div>
        <div className="form-group span-2">
          <label>Correo electrónico *</label>
          <input type="email" value={data.email} onChange={(e) => onChange("email", e.target.value)} placeholder="maria@ejemplo.com" required />
          <p className="field-note">Se usará para notificaciones de citas.</p>
        </div>
        <div className="form-group span-2">
          <label>Especialidad *</label>
          <select value={data.specialty} onChange={(e) => onChange("specialty", e.target.value)} required>
            <option value="">Selecciona tu especialidad…</option>
            {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Años de experiencia</label>
          <input type="number" min="0" max="60" value={data.years_experience} onChange={(e) => onChange("years_experience", e.target.value)} placeholder="10" />
        </div>
        <div className="form-group span-2">
          <label>Idiomas que manejas</label>
          <div className="lang-grid">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                className={`lang-btn ${data.languages.includes(lang) ? "selected" : ""}`}
                onClick={() => toggleLanguage(lang)}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="step-actions">
        <button
          className="btn-primary"
          onClick={onNext}
          disabled={!data.full_name || !data.email || !data.specialty}
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}

// ─── Step 2: Profile ──────────────────────────────────────────────────────────

function Step2({
  data, onChange, onNext, onBack,
}: {
  data: OnboardingData;
  onChange: (k: keyof OnboardingData, v: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div className="step-content">
      <h2 className="step-title">Tu perfil público</h2>
      <p className="step-sub">Los pacientes verán esta información al elegir su especialista.</p>

      <div className="form-grid">
        <div className="form-group span-2">
          <label>Biografía / presentación *</label>
          <textarea
            rows={5}
            value={data.bio}
            onChange={(e) => onChange("bio", e.target.value)}
            placeholder="Describe tu enfoque, experiencia y los padecimientos que tratas…"
            required
          />
          <p className="field-note">{data.bio.length}/500 caracteres recomendados.</p>
        </div>
        <div className="form-group span-2">
          <label>URL de foto de perfil</label>
          <input type="url" value={data.photo_url} onChange={(e) => onChange("photo_url", e.target.value)} placeholder="https://…" />
          <p className="field-note">Sube tu foto a Google Drive, Cloudinary u otro servicio y pega el enlace público.</p>
        </div>
        <div className="form-group span-2">
          <label>Usuario en Cal.com *</label>
          <div className="input-prefix-wrap">
            <span className="input-prefix">cal.com/</span>
            <input
              type="text"
              value={data.cal_username}
              onChange={(e) => onChange("cal_username", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="dra-maria-garcia"
              required
              className="with-prefix"
            />
          </div>
          <p className="field-note">Crea tu cuenta en <a href="https://cal.com" target="_blank" rel="noopener noreferrer" className="link">cal.com</a> y conecta tu calendario. Los pacientes reservarán directamente en tus horarios disponibles.</p>
        </div>
      </div>

      <div className="step-actions">
        <button className="btn-ghost" onClick={onBack}>← Atrás</button>
        <button className="btn-primary" onClick={onNext} disabled={!data.bio || !data.cal_username}>
          Continuar →
        </button>
      </div>
    </div>
  );
}

// ─── Step 3: Pricing ──────────────────────────────────────────────────────────

function Step3({
  data, onChange, onNext, onBack,
}: {
  data: OnboardingData;
  onChange: (k: keyof OnboardingData, v: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const price = parseFloat(data.price_per_session) || 0;
  const fee5 = price * 0.05;
  const fee43 = price * 0.043;
  const net5 = price - fee5;
  const net43 = price - fee43;

  const fmt = (n: number) =>
    new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency, minimumFractionDigits: 0 }).format(n);

  return (
    <div className="step-content">
      <h2 className="step-title">Define tu precio</h2>
      <p className="step-sub">Tú fijas el precio. Nosotros cobramos una pequeña comisión.</p>

      <div className="form-grid">
        <div className="form-group">
          <label>Precio por consulta *</label>
          <div className="input-prefix-wrap">
            <span className="input-prefix">$</span>
            <input
              type="number"
              min="100"
              step="50"
              value={data.price_per_session}
              onChange={(e) => onChange("price_per_session", e.target.value)}
              placeholder="800"
              required
              className="with-prefix"
            />
          </div>
        </div>
        <div className="form-group">
          <label>Moneda</label>
          <select value={data.currency} onChange={(e) => onChange("currency", e.target.value)}>
            <option value="MXN">MXN — Peso mexicano</option>
            <option value="USD">USD — Dólar americano</option>
          </select>
        </div>
      </div>

      {price > 0 && (
        <div className="commission-table">
          <p className="commission-title">Simulación de comisión</p>
          <table>
            <thead>
              <tr>
                <th>Volumen mensual</th>
                <th>Comisión</th>
                <th>Lo que recibes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1–19 consultas</td>
                <td className="fee-pct">5% ({fmt(fee5)})</td>
                <td className="net-val">{fmt(net5)}</td>
              </tr>
              <tr className="highlight-row">
                <td>20+ consultas 🎯</td>
                <td className="fee-pct">4.3% ({fmt(fee43)})</td>
                <td className="net-val">{fmt(net43)}</td>
              </tr>
            </tbody>
          </table>
          <p className="commission-note">La comisión baja automáticamente al alcanzar 20 consultas/mes. Sin planes ni cuotas fijas.</p>
        </div>
      )}

      <div className="step-actions">
        <button className="btn-ghost" onClick={onBack}>← Atrás</button>
        <button className="btn-primary" onClick={onNext} disabled={!data.price_per_session || parseFloat(data.price_per_session) < 100}>
          Continuar →
        </button>
      </div>
    </div>
  );
}

// ─── Step 4: Stripe Connect ───────────────────────────────────────────────────

function Step4({
  specialistId,
  onBack,
}: {
  specialistId: string | null;
  onBack: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function connectStripe() {
    if (!specialistId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specialistId }),
      });
      if (!res.ok) throw new Error("No se pudo conectar con Stripe.");
      const { url } = await res.json();
      window.location.href = url;
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error al conectar Stripe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="step-content">
      <h2 className="step-title">Configura tus pagos</h2>
      <p className="step-sub">Conecta tu cuenta bancaria para recibir transferencias semanales automáticas.</p>

      <div className="stripe-card">
        <div className="stripe-logo">
          <svg viewBox="0 0 60 25" fill="none" xmlns="http://www.w3.org/2000/svg" height="28">
            <path d="M0 0h60v25H0z" fill="none"/>
            <path d="M13.976 9.315c-2.812-.897-4.168-1.25-4.168-2.314 0-.986.854-1.382 2.267-1.382 1.776 0 3.628.703 5.152 1.623l.752-4.647C16.227 1.644 14.07.5 11.12.5 7.08.5 4.15 2.782 4.15 6.502c0 3.78 2.866 5.045 5.716 5.967 2.75.885 3.705 1.37 3.705 2.46 0 1.09-.895 1.56-2.53 1.56-2.016 0-4.18-.82-5.844-2.098l-.787 4.717c1.595 1.134 3.97 1.891 6.36 1.891 4.2 0 7.04-2.13 7.04-6.054-.006-3.871-2.958-5.12-5.83-5.63" fill="#635BFF"/>
          </svg>
          <span>Stripe Connect</span>
        </div>
        <p className="stripe-desc">
          Consultorio24 usa Stripe para procesar pagos de forma segura. Tu cuenta bancaria está protegida y los fondos se transfieren semanalmente.
        </p>
        <ul className="stripe-features">
          <li>✓ Transferencias semanales automáticas</li>
          <li>✓ Sin cuotas adicionales de Stripe para México</li>
          <li>✓ Dashboard de ingresos en tiempo real</li>
          <li>✓ Protección contra fraude incluida</li>
        </ul>

        {specialistId ? (
          <button className="btn-stripe" onClick={connectStripe} disabled={loading}>
            {loading ? "Redirigiendo…" : "Conectar mi cuenta bancaria →"}
          </button>
        ) : (
          <p className="form-error">Error al guardar tus datos. Por favor regresa y verifica.</p>
        )}
      </div>

      <div className="step-actions">
        <button className="btn-ghost" onClick={onBack}>← Atrás</button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(EMPTY);
  const [specialistId, setSpecialistId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function update(key: keyof OnboardingData, value: string | string[]) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function saveAndAdvanceToStep4() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/specialists/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          years_experience: parseInt(data.years_experience) || 0,
          price_per_session: parseFloat(data.price_per_session),
        }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? "Error al guardar datos.");
      }
      const { id } = await res.json();
      setSpecialistId(id);
      setStep(4);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <style>{styles}</style>
      <div className="page">
        <div className="onboarding-card">
          <div className="brand">
            <span className="brand-gold">Consultorio</span>24
          </div>

          <Steps current={step} />

          {saveError && (
            <div className="error-banner">{saveError}</div>
          )}

          {step === 1 && (
            <Step1
              data={data}
              onChange={update as (k: keyof OnboardingData, v: string | string[]) => void}
              onNext={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <Step2
              data={data}
              onChange={update as (k: keyof OnboardingData, v: string) => void}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}
          {step === 3 && (
            <Step3
              data={data}
              onChange={update as (k: keyof OnboardingData, v: string) => void}
              onNext={saveAndAdvanceToStep4}
              onBack={() => setStep(2)}
            />
          )}
          {step === 4 && (
            <Step4
              specialistId={specialistId}
              onBack={() => setStep(3)}
            />
          )}

          {saving && (
            <div className="saving-overlay">
              <div className="spinner" />
              <p>Guardando información…</p>
            </div>
          )}
        </div>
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
  .page { min-height: 100vh; display: flex; align-items: flex-start; justify-content: center; padding: 2rem 1.25rem 4rem; }
  .onboarding-card { background: var(--navy-card); border: 1px solid var(--border); border-radius: var(--radius); width: 100%; max-width: 600px; padding: 2.5rem; position: relative; }

  .brand { font-family: Georgia, serif; font-size: 1.1rem; text-align: center; margin-bottom: 2rem; }
  .brand-gold { color: var(--gold); }

  /* ── Steps indicator ── */
  .steps { display: flex; gap: 0; margin-bottom: 2.5rem; }
  .step { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; position: relative; }
  .step:not(:last-child)::after { content: ''; position: absolute; top: 14px; left: 50%; width: 100%; height: 2px; background: var(--border); z-index: 0; }
  .step.done:not(:last-child)::after, .step.active:not(:last-child)::after { background: var(--violet); }
  .step-dot { width: 28px; height: 28px; border-radius: 50%; background: var(--navy); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 600; z-index: 1; transition: all 0.2s; }
  .step.active .step-dot { border-color: var(--violet); background: var(--violet); color: #fff; }
  .step.done .step-dot { border-color: var(--violet); background: var(--violet); color: #fff; }
  .step-label { font-size: 0.65rem; color: var(--muted); text-align: center; }
  .step.active .step-label { color: var(--text); }

  /* ── Step content ── */
  .step-content { }
  .step-title { font-family: Georgia, serif; font-size: 1.4rem; font-weight: 400; margin-bottom: 0.35rem; }
  .step-sub { color: var(--muted); font-size: 0.85rem; margin-bottom: 1.75rem; }
  .step-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 2rem; }

  /* ── Form ── */
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; }
  .form-group { display: flex; flex-direction: column; gap: 0.4rem; }
  .form-group.span-2 { grid-column: 1 / -1; }
  .form-group label { font-size: 0.74rem; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--muted); }
  .form-group input, .form-group select, .form-group textarea {
    background: var(--navy); border: 1px solid var(--border); border-radius: 8px; color: var(--text);
    padding: 0.7rem 0.9rem; font-size: 0.9rem; outline: none; width: 100%; transition: border-color 0.15s;
    font-family: inherit;
  }
  .form-group textarea { resize: vertical; }
  .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--violet); }
  .form-group input::placeholder, .form-group textarea::placeholder { color: var(--muted); }
  .form-group select option { background: var(--navy); }
  .field-note { font-size: 0.73rem; color: var(--muted); }
  .form-error { color: #f87171; font-size: 0.8rem; }
  .link { color: var(--gold); text-decoration: none; }
  .link:hover { text-decoration: underline; }

  /* Input with prefix */
  .input-prefix-wrap { display: flex; align-items: center; background: var(--navy); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; transition: border-color 0.15s; }
  .input-prefix-wrap:focus-within { border-color: var(--violet); }
  .input-prefix { padding: 0 0.8rem; color: var(--muted); font-size: 0.85rem; background: rgba(255,255,255,0.04); border-right: 1px solid var(--border); white-space: nowrap; height: 100%; display: flex; align-items: center; }
  .form-group input.with-prefix { border: none; border-radius: 0; background: transparent; }
  .form-group input.with-prefix:focus { outline: none; }

  /* Language buttons */
  .lang-grid { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .lang-btn { background: var(--navy); border: 1px solid var(--border); color: var(--muted); border-radius: 20px; padding: 0.4rem 1rem; font-size: 0.82rem; cursor: pointer; transition: all 0.15s; }
  .lang-btn.selected { background: rgba(91,94,244,0.2); border-color: var(--violet); color: var(--text); }

  /* Commission table */
  .commission-table { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; padding: 1.1rem; margin-top: 1rem; }
  .commission-title { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--muted); margin-bottom: 0.75rem; }
  .commission-table table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  .commission-table th { text-align: left; color: var(--muted); font-weight: 500; font-size: 0.75rem; padding: 0.4rem 0; border-bottom: 1px solid var(--border); }
  .commission-table td { padding: 0.55rem 0; border-bottom: 1px solid var(--border); }
  .commission-table tr:last-child td { border-bottom: none; }
  .fee-pct { color: var(--muted); }
  .net-val { font-weight: 600; color: #4ade80; }
  .highlight-row td { background: rgba(91,94,244,0.07); padding-left: 0.5rem; }
  .commission-note { font-size: 0.73rem; color: var(--muted); margin-top: 0.75rem; }

  /* Stripe step */
  .stripe-card { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; padding: 1.5rem; margin: 1.5rem 0; }
  .stripe-logo { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.85rem; font-weight: 600; font-size: 1rem; }
  .stripe-desc { font-size: 0.85rem; color: var(--muted); line-height: 1.6; margin-bottom: 1rem; }
  .stripe-features { list-style: none; display: flex; flex-direction: column; gap: 0.4rem; margin-bottom: 1.25rem; }
  .stripe-features li { font-size: 0.83rem; color: var(--muted); }
  .stripe-features li::first-letter { color: #4ade80; }
  .btn-stripe { background: #635BFF; color: #fff; border: none; border-radius: 8px; padding: 0.85rem 1.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; width: 100%; transition: background 0.2s; }
  .btn-stripe:hover { background: #5249e0; }
  .btn-stripe:disabled { opacity: 0.55; cursor: not-allowed; }

  /* Buttons */
  .btn-primary { background: var(--violet); color: #fff; border: none; border-radius: 8px; padding: 0.75rem 1.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: background 0.2s; }
  .btn-primary:hover { background: #4a4de0; }
  .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn-ghost { background: none; border: 1px solid var(--border); color: var(--muted); border-radius: 8px; padding: 0.65rem 1.2rem; font-size: 0.85rem; cursor: pointer; transition: border-color 0.15s, color 0.15s; }
  .btn-ghost:hover { border-color: var(--muted); color: var(--text); }

  /* Error banner */
  .error-banner { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #f87171; border-radius: 8px; padding: 0.85rem; margin-bottom: 1.25rem; font-size: 0.85rem; }

  /* Saving overlay */
  .saving-overlay { position: absolute; inset: 0; background: rgba(11,23,64,0.8); border-radius: var(--radius); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; color: var(--muted); font-size: 0.85rem; }
  .spinner { width: 32px; height: 32px; border: 3px solid var(--border); border-top-color: var(--violet); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media (max-width: 580px) {
    .form-grid { grid-template-columns: 1fr; }
    .form-group.span-2 { grid-column: auto; }
    .onboarding-card { padding: 1.5rem; }
    .step-label { display: none; }
  }
`;

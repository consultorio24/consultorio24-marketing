"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── Supabase ─────────────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ─── Types ────────────────────────────────────────────────────────────────────
type Specialist = {
  id: string;
  username: string;
  nombre: string;
  apellido: string;
  especialidad: string;
  bio: string;
  precio: number;
  idiomas: string[];
  experiencia: number;
  foto_url: string | null;
  disponible_hoy: boolean;
};

// ─── Brand constants ──────────────────────────────────────────────────────────
const C = {
  navy: "#0B1740",
  gold: "#C9A84C",
  violet: "#5B5EF4",
  text: "#F0EDE6",
  serif: "'Cormorant Garamond', Georgia, serif",
  sans: "'Helvetica Neue', Helvetica, Arial, sans-serif",
};

// ─── Mock data ────────────────────────────────────────────────────────────────
// TODO: conectar Supabase → supabase.from("specialists").select("*").eq("is_public", true)
const MOCK_SPECIALISTS: Specialist[] = [
  { id: "1", username: "ana-garcia", nombre: "Ana", apellido: "García", especialidad: "Psicología", bio: "Especialista en terapia cognitivo-conductual con enfoque en ansiedad, depresión y relaciones interpersonales. Más de 8 años acompañando procesos de cambio.", precio: 850, idiomas: ["Español", "Inglés"], experiencia: 8, foto_url: null, disponible_hoy: true },
  { id: "2", username: "carlos-mendez", nombre: "Carlos", apellido: "Méndez", especialidad: "Médico General", bio: "Médico general con especialización en medicina preventiva. Consultas de seguimiento, orientación clínica y referencia a especialistas cuando es necesario.", precio: 600, idiomas: ["Español"], experiencia: 12, foto_url: null, disponible_hoy: true },
  { id: "3", username: "sofia-reyes", nombre: "Sofía", apellido: "Reyes", especialidad: "Nutriología", bio: "Nutrióloga clínica y deportiva. Planes alimenticios personalizados basados en evidencia, orientados a mejorar tu relación con la comida y tu rendimiento.", precio: 700, idiomas: ["Español", "Inglés", "Francés"], experiencia: 6, foto_url: null, disponible_hoy: false },
  { id: "4", username: "luis-herrera", nombre: "Luis", apellido: "Herrera", especialidad: "Terapia", bio: "Terapeuta familiar y de pareja. Trabajo desde el enfoque sistémico para ayudar a familias y parejas a mejorar su comunicación y resolver conflictos.", precio: 900, idiomas: ["Español"], experiencia: 15, foto_url: null, disponible_hoy: true },
  { id: "5", username: "mariana-lopez", nombre: "Mariana", apellido: "López", especialidad: "Dermatología", bio: "Dermatóloga con subespecialidad en dermatología cosmética y dermatología pediátrica. Diagnóstico y orientación para condiciones de piel, cabello y uñas.", precio: 1100, idiomas: ["Español", "Inglés"], experiencia: 9, foto_url: null, disponible_hoy: false },
  { id: "6", username: "jorge-santos", nombre: "Jorge", apellido: "Santos", especialidad: "Psicología", bio: "Psicólogo clínico especializado en trauma, duelo y desarrollo personal. Utilizo EMDR y mindfulness como herramientas terapéuticas complementarias.", precio: 950, idiomas: ["Español", "Portugués"], experiencia: 11, foto_url: null, disponible_hoy: true },
  { id: "7", username: "valeria-ruiz", nombre: "Valeria", apellido: "Ruiz", especialidad: "Nutriología", bio: "Nutrición clínica enfocada en enfermedades metabólicas, diabetes y síndrome metabólico. Consultas basadas en análisis de laboratorio y hábitos del paciente.", precio: 750, idiomas: ["Español", "Inglés"], experiencia: 5, foto_url: null, disponible_hoy: true },
  { id: "8", username: "miguel-torres", nombre: "Miguel", apellido: "Torres", especialidad: "Médico General", bio: "Médico de primer contacto con enfoque integral. Atiendo desde urgencias menores hasta seguimiento de enfermedades crónicas. Disponible 7 días a la semana.", precio: 550, idiomas: ["Español"], experiencia: 7, foto_url: null, disponible_hoy: true },
];

const ESPECIALIDADES = ["Todas", "Médico General", "Psicología", "Terapia", "Nutriología", "Dermatología"];
const IDIOMAS_OPTS = ["Todos", "Español", "Inglés", "Francés", "Portugués"];
const PRECIO_MAX_OPTS = [{ label: "Cualquier precio", value: 99999 }, { label: "Hasta $600", value: 600 }, { label: "Hasta $800", value: 800 }, { label: "Hasta $1,000", value: 1000 }];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(nombre: string, apellido: string) {
  return `${nombre[0]}${apellido[0]}`.toUpperCase();
}

function getAvatarColor(id: string) {
  const colors = [
    ["rgba(91,94,244,0.3)", "#8b8ef8"],
    ["rgba(201,168,76,0.2)", "#C9A84C"],
    ["rgba(52,211,153,0.2)", "#6ee7b7"],
    ["rgba(251,146,60,0.2)", "#fb923c"],
    ["rgba(167,139,250,0.2)", "#c4b5fd"],
  ];
  return colors[parseInt(id) % colors.length];
}

// ─── Icons ────────────────────────────────────────────────────────────────────
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="#C9A84C" stroke="none">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function ChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ─── Specialist Card ──────────────────────────────────────────────────────────
function SpecialistCard({ specialist }: { specialist: Specialist }) {
  const [bg, accent] = getAvatarColor(specialist.id);

  return (
    <a
      href={`/${specialist.username}`}
      style={{ textDecoration: "none", display: "block" }}
      className="specialist-card"
    >
      <article
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
          border: "1px solid rgba(201,168,76,0.15)",
          borderRadius: "18px",
          padding: "28px",
          height: "100%",
          position: "relative",
          overflow: "hidden",
          transition: "transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease",
          display: "flex",
          flexDirection: "column",
          cursor: "pointer",
        }}
      >
        {/* Disponible badge */}
        {specialist.disponible_hoy && (
          <div
            style={{
              position: "absolute",
              top: "16px",
              right: "16px",
              display: "flex",
              alignItems: "center",
              gap: "5px",
              background: "rgba(52,211,153,0.1)",
              border: "1px solid rgba(52,211,153,0.25)",
              borderRadius: "20px",
              padding: "3px 10px",
              fontSize: "10px",
              fontWeight: 600,
              color: "#6ee7b7",
              letterSpacing: "0.06em",
              fontFamily: C.sans,
            }}
          >
            <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#6ee7b7", display: "inline-block" }} />
            Disponible hoy
          </div>
        )}

        {/* Avatar + name */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: bg,
              border: `1.5px solid ${accent}40`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              fontFamily: C.serif,
              fontSize: "20px",
              fontWeight: 600,
              color: accent,
            }}
          >
            {specialist.foto_url ? (
              <img src={specialist.foto_url} alt={specialist.nombre} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
            ) : (
              getInitials(specialist.nombre, specialist.apellido)
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontFamily: C.serif, fontSize: "20px", fontWeight: 600, color: C.text, margin: "0 0 2px", lineHeight: 1.2 }}>
              {specialist.nombre} {specialist.apellido}
            </p>
            <p style={{ fontSize: "11px", color: C.gold, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0, fontWeight: 600, fontFamily: C.sans }}>
              {specialist.especialidad}
            </p>
          </div>
        </div>

        {/* Bio */}
        <p
          style={{
            fontSize: "13px",
            color: "rgba(240,237,230,0.55)",
            lineHeight: 1.65,
            margin: "0 0 20px",
            fontFamily: C.sans,
            flex: 1,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical" as any,
            overflow: "hidden",
          }}
        >
          {specialist.bio}
        </p>

        {/* Tags */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "20px" }}>
          <span style={{
            background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "20px", padding: "3px 10px", fontSize: "11px", color: "rgba(240,237,230,0.45)",
            display: "flex", alignItems: "center", gap: "4px", fontFamily: C.sans,
          }}>
            <ClockIcon />
            {specialist.experiencia} años exp.
          </span>
          {specialist.idiomas.slice(0, 2).map((idioma) => (
            <span key={idioma} style={{
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "20px", padding: "3px 10px", fontSize: "11px", color: "rgba(240,237,230,0.45)",
              fontFamily: C.sans,
            }}>
              {idioma}
            </span>
          ))}
          {specialist.idiomas.length > 2 && (
            <span style={{
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "20px", padding: "3px 10px", fontSize: "11px", color: "rgba(240,237,230,0.35)",
              fontFamily: C.sans,
            }}>
              +{specialist.idiomas.length - 2}
            </span>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: "16px",
            borderTop: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div>
            <span style={{ fontFamily: C.serif, fontSize: "22px", fontWeight: 600, color: C.text }}>
              ${specialist.precio.toLocaleString("es-MX")}
            </span>
            <span style={{ fontSize: "12px", color: "rgba(240,237,230,0.35)", marginLeft: "4px", fontFamily: C.sans }}>
              /sesión
            </span>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #5B5EF4, #7b7ef6)",
              color: "#fff",
              borderRadius: "8px",
              padding: "8px 16px",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.05em",
              fontFamily: C.sans,
            }}
          >
            Ver perfil →
          </div>
        </div>
      </article>
    </a>
  );
}

// ─── Filter Select ────────────────────────────────────────────────────────────
function FilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string | number }[];
}) {
  return (
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(201,168,76,0.2)",
          borderRadius: "10px",
          padding: "10px 36px 10px 14px",
          color: C.text,
          fontSize: "13px",
          outline: "none",
          cursor: "pointer",
          appearance: "none",
          fontFamily: C.sans,
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='rgba(201,168,76,0.5)' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 12px center",
          minWidth: "160px",
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)} style={{ background: "#0B1740" }}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DirectorioPage() {
  const [specialists, setSpecialists] = useState<Specialist[]>(MOCK_SPECIALISTS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterEspecialidad, setFilterEspecialidad] = useState("Todas");
  const [filterIdioma, setFilterIdioma] = useState("Todos");
  const [filterPrecio, setFilterPrecio] = useState("99999");
  const [filterDisponible, setFilterDisponible] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // TODO: conectar Supabase
  // useEffect(() => {
  //   setLoading(true);
  //   supabase.from("specialists").select("*").eq("is_public", true).then(({ data }) => {
  //     if (data) setSpecialists(data);
  //     setLoading(false);
  //   });
  // }, []);

  // ── Filtered list ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return specialists.filter((s) => {
      const q = search.toLowerCase();
      if (q && !`${s.nombre} ${s.apellido}`.toLowerCase().includes(q) && !s.especialidad.toLowerCase().includes(q))
        return false;
      if (filterEspecialidad !== "Todas" && s.especialidad !== filterEspecialidad) return false;
      if (filterIdioma !== "Todos" && !s.idiomas.includes(filterIdioma)) return false;
      if (s.precio > Number(filterPrecio)) return false;
      if (filterDisponible && !s.disponible_hoy) return false;
      return true;
    });
  }, [specialists, search, filterEspecialidad, filterIdioma, filterPrecio, filterDisponible]);

  const hasActiveFilters =
    filterEspecialidad !== "Todas" || filterIdioma !== "Todos" || filterPrecio !== "99999" || filterDisponible;

  function clearFilters() {
    setFilterEspecialidad("Todas");
    setFilterIdioma("Todos");
    setFilterPrecio("99999");
    setFilterDisponible(false);
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&display=swap');
        * { box-sizing: border-box; }
        
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.45s ease forwards; }
        
        .specialist-card article:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 48px rgba(0,0,0,0.35);
          border-color: rgba(201,168,76,0.3) !important;
        }
        
        input::placeholder { color: rgba(240,237,230,0.25); }
        input:focus { border-color: rgba(201,168,76,0.5) !important; outline: none; }
        
        @keyframes card-in {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .card-in { animation: card-in 0.35s ease forwards; }
        
        @media (max-width: 640px) {
          .filter-row { flex-wrap: wrap; }
          .grid-3 { grid-template-columns: 1fr !important; }
        }
        @media (min-width: 641px) and (max-width: 1024px) {
          .grid-3 { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          background: C.navy,
          backgroundImage: `
            radial-gradient(ellipse 100% 50% at 50% 0%, rgba(91,94,244,0.14) 0%, transparent 65%),
            radial-gradient(ellipse 50% 30% at 10% 80%, rgba(201,168,76,0.06) 0%, transparent 50%)
          `,
          fontFamily: C.sans,
        }}
      >
        {/* ── NAV ─────────────────────────────────────────────────────────── */}
        <nav
          style={{
            borderBottom: "1px solid rgba(201,168,76,0.1)",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "64px",
            position: "sticky",
            top: 0,
            background: "rgba(11,23,64,0.9)",
            backdropFilter: "blur(16px)",
            zIndex: 100,
          }}
        >
          <a href="/" style={{ textDecoration: "none" }}>
            <span style={{ fontFamily: C.serif, fontSize: "24px", fontWeight: 700, color: C.text }}>
              Consultorio<span style={{ color: C.gold }}>24</span>
            </span>
          </a>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <a
              href="/mis-citas"
              style={{
                fontSize: "13px",
                color: "rgba(240,237,230,0.5)",
                textDecoration: "none",
                fontWeight: 500,
                letterSpacing: "0.03em",
              }}
            >
              Mis citas
            </a>
            <a
              href="/onboarding"
              style={{
                background: "linear-gradient(135deg, #C9A84C, #e0bf72)",
                color: C.navy,
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "12px",
                fontWeight: 700,
                textDecoration: "none",
                letterSpacing: "0.05em",
                textTransform: "uppercase" as const,
              }}
            >
              Soy especialista
            </a>
          </div>
        </nav>

        <main style={{ padding: "56px 24px 80px", maxWidth: "1200px", margin: "0 auto" }}>
          {/* ── HERO ──────────────────────────────────────────────────────── */}
          <div style={{ textAlign: "center", marginBottom: "52px" }} className="fade-up">
            <p style={{
              fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase",
              color: C.gold, fontWeight: 600, margin: "0 0 14px", fontFamily: C.sans,
            }}>
              Consulta desde donde estés
            </p>
            <h1 style={{
              fontFamily: C.serif, fontSize: "clamp(36px, 6vw, 60px)", fontWeight: 600,
              color: C.text, margin: "0 0 16px", lineHeight: 1.15,
            }}>
              Especialistas en salud
              <br />
              <span style={{ color: C.gold }}>disponibles hoy</span>
            </h1>
            <p style={{
              fontSize: "16px", color: "rgba(240,237,230,0.5)", maxWidth: "520px",
              margin: "0 auto", lineHeight: 1.7, fontFamily: C.sans,
            }}>
              Consulta médica, psicología, nutrición y más — por videollamada, sin filas, sin traslados.
            </p>
          </div>

          {/* ── SEARCH + FILTERS ─────────────────────────────────────────── */}
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(201,168,76,0.12)",
              borderRadius: "16px",
              padding: "20px 24px",
              marginBottom: "36px",
            }}
            className="fade-up"
          >
            {/* Search bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(201,168,76,0.2)",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "16px",
              }}
            >
              <span style={{ color: "rgba(201,168,76,0.6)", flexShrink: 0 }}>
                <SearchIcon />
              </span>
              <input
                type="text"
                placeholder="Buscar por nombre o especialidad…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  color: C.text,
                  fontSize: "15px",
                  fontFamily: C.sans,
                  outline: "none",
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  style={{ background: "none", border: "none", color: "rgba(240,237,230,0.3)", cursor: "pointer", padding: "0", display: "flex" }}
                >
                  <XIcon />
                </button>
              )}
            </div>

            {/* Filter row */}
            <div
              className="filter-row"
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <FilterSelect
                value={filterEspecialidad}
                onChange={setFilterEspecialidad}
                options={ESPECIALIDADES.map((e) => ({ label: e, value: e }))}
              />
              <FilterSelect
                value={filterIdioma}
                onChange={setFilterIdioma}
                options={IDIOMAS_OPTS.map((i) => ({ label: i, value: i }))}
              />
              <FilterSelect
                value={filterPrecio}
                onChange={setFilterPrecio}
                options={PRECIO_MAX_OPTS.map((p) => ({ label: p.label, value: p.value }))}
              />

              {/* Disponible hoy toggle */}
              <button
                onClick={() => setFilterDisponible((v) => !v)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  background: filterDisponible ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.05)",
                  border: `1px solid ${filterDisponible ? "rgba(52,211,153,0.35)" : "rgba(201,168,76,0.2)"}`,
                  borderRadius: "10px",
                  padding: "10px 14px",
                  color: filterDisponible ? "#6ee7b7" : "rgba(240,237,230,0.5)",
                  fontSize: "13px",
                  fontWeight: filterDisponible ? 600 : 400,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  fontFamily: C.sans,
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{
                  width: "7px", height: "7px", borderRadius: "50%",
                  background: filterDisponible ? "#6ee7b7" : "rgba(240,237,230,0.2)",
                  transition: "background 0.15s",
                }} />
                Disponible hoy
              </button>

              {/* Clear filters */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  style={{
                    display: "flex", alignItems: "center", gap: "5px",
                    background: "transparent", border: "1px solid rgba(239,68,68,0.25)",
                    borderRadius: "10px", padding: "10px 14px",
                    color: "#f87171", fontSize: "12px", fontWeight: 600,
                    cursor: "pointer", fontFamily: C.sans, letterSpacing: "0.03em",
                  }}
                >
                  <XIcon />
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {/* ── RESULTS COUNT ─────────────────────────────────────────────── */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <p style={{ fontSize: "13px", color: "rgba(240,237,230,0.4)", margin: 0, fontFamily: C.sans }}>
              {filtered.length === 0 ? "Sin resultados" : (
                <>
                  <span style={{ color: C.text, fontWeight: 600 }}>{filtered.length}</span>
                  {" "}especialista{filtered.length !== 1 ? "s" : ""}
                  {hasActiveFilters || search ? " encontrados" : " disponibles"}
                </>
              )}
            </p>
            {filtered.some((s) => s.disponible_hoy) && (
              <p style={{ fontSize: "12px", color: "#6ee7b7", margin: 0, fontFamily: C.sans, display: "flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#6ee7b7", display: "inline-block" }} />
                {filtered.filter((s) => s.disponible_hoy).length} disponibles hoy
              </p>
            )}
          </div>

          {/* ── GRID ──────────────────────────────────────────────────────── */}
          {loading ? (
            <div style={{ textAlign: "center", padding: "80px 0" }}>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: C.gold, display: "inline-block", animation: "pulse-dot 1s ease-in-out infinite" }} />
            </div>
          ) : filtered.length === 0 ? (
            <div
              style={{
                textAlign: "center", padding: "80px 40px",
                background: "rgba(255,255,255,0.02)",
                border: "1px dashed rgba(201,168,76,0.15)",
                borderRadius: "20px",
              }}
            >
              <p style={{ fontFamily: C.serif, fontSize: "24px", color: "rgba(240,237,230,0.4)", margin: "0 0 8px" }}>
                Sin resultados
              </p>
              <p style={{ fontSize: "14px", color: "rgba(240,237,230,0.25)", margin: "0 0 20px", fontFamily: C.sans }}>
                Prueba ajustando los filtros o busca con otro término.
              </p>
              <button
                onClick={() => { clearFilters(); setSearch(""); }}
                style={{
                  background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.25)",
                  borderRadius: "8px", padding: "10px 20px", color: C.gold, fontSize: "13px",
                  fontWeight: 600, cursor: "pointer", fontFamily: C.sans,
                }}
              >
                Ver todos los especialistas
              </button>
            </div>
          ) : (
            <div
              className="grid-3"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "20px",
              }}
            >
              {filtered.map((s, i) => (
                <div
                  key={s.id}
                  className="card-in specialist-card"
                  style={{ animationDelay: `${i * 0.06}s` }}
                >
                  <SpecialistCard specialist={s} />
                </div>
              ))}
            </div>
          )}

          {/* ── CTA ESPECIALISTAS ─────────────────────────────────────────── */}
          <div
            style={{
              marginTop: "80px",
              background: "linear-gradient(135deg, rgba(91,94,244,0.12) 0%, rgba(201,168,76,0.08) 100%)",
              border: "1px solid rgba(201,168,76,0.15)",
              borderRadius: "20px",
              padding: "48px 40px",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.gold, fontWeight: 600, margin: "0 0 12px", fontFamily: C.sans }}>
              ¿Eres profesional de la salud?
            </p>
            <h2 style={{ fontFamily: C.serif, fontSize: "32px", fontWeight: 600, color: C.text, margin: "0 0 12px" }}>
              Empieza a recibir pacientes hoy
            </h2>
            <p style={{ fontSize: "15px", color: "rgba(240,237,230,0.5)", margin: "0 0 28px", lineHeight: 1.7, maxWidth: "480px", marginLeft: "auto", marginRight: "auto", fontFamily: C.sans }}>
              Sin cuotas fijas. Solo 5% por consulta completada. Tú defines tu precio y horarios.
            </p>
            <a
              href="/onboarding"
              style={{
                display: "inline-block",
                background: "linear-gradient(135deg, #C9A84C, #e0bf72)",
                color: C.navy,
                borderRadius: "10px",
                padding: "14px 36px",
                fontSize: "14px",
                fontWeight: 700,
                textDecoration: "none",
                letterSpacing: "0.06em",
                textTransform: "uppercase" as const,
              }}
            >
              Registrarme como especialista →
            </a>
          </div>
        </main>
      </div>
    </>
  );
}

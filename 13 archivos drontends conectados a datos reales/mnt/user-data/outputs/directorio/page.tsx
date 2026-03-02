"use client";

import { useEffect, useState, useCallback, useRef } from "react";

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
}

interface Filters {
  search: string;
  specialty: string;
  language: string;
  maxPrice: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(price);
}

const SPECIALTIES = [
  "Psicología",
  "Psiquiatría",
  "Medicina General",
  "Nutrición",
  "Dermatología",
  "Ginecología",
  "Pediatría",
  "Cardiología",
  "Endocrinología",
  "Neurología",
  "Oncología",
  "Urología",
  "Oftalmología",
  "Otorrinolaringología",
  "Traumatología",
];

const LANGUAGES = ["Español", "Inglés", "Francés", "Portugués"];

// ─── Specialist Card ──────────────────────────────────────────────────────────

function SpecialistCard({ specialist }: { specialist: Specialist }) {
  return (
    <a href={`/${specialist.username}`} className="spec-card">
      <div className="spec-card-header">
        {specialist.photo_url ? (
          <img src={specialist.photo_url} alt={specialist.full_name} className="card-avatar" />
        ) : (
          <div className="card-avatar card-avatar-placeholder">
            {specialist.full_name.charAt(0)}
          </div>
        )}
        <div className="card-meta">
          <p className="card-specialty">{specialist.specialty}</p>
          <h3 className="card-name">{specialist.full_name}</h3>
          {specialist.years_experience > 0 && (
            <p className="card-exp">{specialist.years_experience} años de experiencia</p>
          )}
        </div>
      </div>

      {specialist.bio && (
        <p className="card-bio">{specialist.bio.length > 120 ? specialist.bio.slice(0, 120) + "…" : specialist.bio}</p>
      )}

      <div className="card-footer">
        <div className="card-tags">
          {specialist.languages?.slice(0, 2).map((l) => (
            <span key={l} className="tag">{l}</span>
          ))}
        </div>
        <div className="card-price">
          <span className="price-val">{formatPrice(specialist.price_per_session, specialist.currency)}</span>
          <span className="price-unit">/ consulta</span>
        </div>
      </div>

      <div className="card-cta">
        <span>Ver perfil y reservar</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
      </div>
    </a>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DirectorioPage() {
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    search: "",
    specialty: "",
    language: "",
    maxPrice: "",
  });

  // Debounce search
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => setDebouncedSearch(filters.search), 350);
  }, [filters.search]);

  const fetchSpecialists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (filters.specialty) params.set("specialty", filters.specialty);
      if (filters.language) params.set("language", filters.language);
      if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);

      const res = await fetch(`/api/specialists?${params.toString()}`);
      if (!res.ok) throw new Error("No se pudo cargar el directorio.");
      const data: Specialist[] = await res.json();
      setSpecialists(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error desconocido.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.specialty, filters.language, filters.maxPrice]);

  useEffect(() => {
    fetchSpecialists();
  }, [fetchSpecialists]);

  function updateFilter(key: keyof Filters, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function clearFilters() {
    setFilters({ search: "", specialty: "", language: "", maxPrice: "" });
  }

  const hasActiveFilters = filters.specialty || filters.language || filters.maxPrice;

  return (
    <>
      <style>{styles}</style>
      <div className="page">

        {/* ── Hero ── */}
        <header className="dir-header">
          <div className="brand">
            <span className="brand-gold">Consultorio</span>24
          </div>
          <h1 className="dir-title">Encuentra tu especialista</h1>
          <p className="dir-sub">Consultas médicas y de salud mental 100% en línea · México</p>

          {/* Search */}
          <div className="search-wrap">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="search"
              className="search-input"
              placeholder="Buscar por nombre, especialidad…"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
        </header>

        {/* ── Filters ── */}
        <div className="filters-bar">
          <select
            className="filter-select"
            value={filters.specialty}
            onChange={(e) => updateFilter("specialty", e.target.value)}
          >
            <option value="">Todas las especialidades</option>
            {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <select
            className="filter-select"
            value={filters.language}
            onChange={(e) => updateFilter("language", e.target.value)}
          >
            <option value="">Cualquier idioma</option>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>

          <select
            className="filter-select"
            value={filters.maxPrice}
            onChange={(e) => updateFilter("maxPrice", e.target.value)}
          >
            <option value="">Cualquier precio</option>
            <option value="500">Hasta $500</option>
            <option value="1000">Hasta $1,000</option>
            <option value="1500">Hasta $1,500</option>
            <option value="2000">Hasta $2,000</option>
          </select>

          {hasActiveFilters && (
            <button className="btn-clear" onClick={clearFilters}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              Limpiar filtros
            </button>
          )}
        </div>

        {/* ── Results ── */}
        <div className="results-meta">
          {!loading && !error && (
            <p>
              {specialists.length === 0
                ? "No se encontraron especialistas con estos filtros."
                : `${specialists.length} especialista${specialists.length !== 1 ? "s" : ""} encontrado${specialists.length !== 1 ? "s" : ""}`}
            </p>
          )}
        </div>

        {loading ? (
          <div className="grid skeleton-grid">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton-header">
                  <div className="skeleton-avatar" />
                  <div className="skeleton-lines">
                    <div className="skeleton-line short" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line short" />
                  </div>
                </div>
                <div className="skeleton-line" style={{ marginTop: "1rem" }} />
                <div className="skeleton-line short" style={{ marginTop: "0.5rem" }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="error-state">
            <p>{error}</p>
            <button className="btn-primary" onClick={fetchSpecialists}>Reintentar</button>
          </div>
        ) : specialists.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <p>No encontramos especialistas con esos criterios.</p>
            <button className="btn-ghost" onClick={clearFilters}>Limpiar filtros</button>
          </div>
        ) : (
          <div className="grid">
            {specialists.map((s) => (
              <SpecialistCard key={s.id} specialist={s} />
            ))}
          </div>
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
    --radius: 12px;
  }

  html, body { background: var(--navy); color: var(--text); font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; min-height: 100vh; }
  .page { max-width: 1100px; margin: 0 auto; padding: 0 1.25rem 4rem; }

  /* ── Header ── */
  .dir-header { text-align: center; padding: 3rem 0 2rem; }
  .brand { font-family: Georgia, serif; font-size: 1rem; color: var(--muted); margin-bottom: 1.25rem; letter-spacing: 0.02em; }
  .brand-gold { color: var(--gold); }
  .dir-title { font-family: Georgia, 'Times New Roman', serif; font-size: 2.5rem; font-weight: 400; margin-bottom: 0.5rem; }
  .dir-sub { color: var(--muted); font-size: 0.9rem; margin-bottom: 2rem; }

  /* ── Search ── */
  .search-wrap { position: relative; max-width: 520px; margin: 0 auto; }
  .search-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
  .search-input { width: 100%; background: var(--navy-card); border: 1px solid var(--border); border-radius: 40px; color: var(--text); padding: 0.85rem 1.2rem 0.85rem 2.75rem; font-size: 0.92rem; outline: none; transition: border-color 0.2s; }
  .search-input:focus { border-color: var(--violet); }
  .search-input::placeholder { color: var(--muted); }

  /* ── Filters ── */
  .filters-bar { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 1.75rem 0 1rem; align-items: center; }
  .filter-select { background: var(--navy-card); border: 1px solid var(--border); border-radius: 8px; color: var(--text); padding: 0.55rem 1rem; font-size: 0.83rem; outline: none; cursor: pointer; transition: border-color 0.15s; }
  .filter-select:focus { border-color: var(--violet); }
  .filter-select option { background: var(--navy); }
  .btn-clear { display: flex; align-items: center; gap: 0.4rem; background: none; border: 1px solid var(--border); color: var(--muted); border-radius: 8px; padding: 0.5rem 0.9rem; font-size: 0.8rem; cursor: pointer; transition: color 0.15s, border-color 0.15s; }
  .btn-clear:hover { color: var(--text); border-color: var(--muted); }

  .results-meta { margin-bottom: 1.25rem; }
  .results-meta p { font-size: 0.82rem; color: var(--muted); }

  /* ── Grid ── */
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.1rem; }

  /* ── Specialist Card ── */
  .spec-card { display: flex; flex-direction: column; background: var(--navy-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.35rem; text-decoration: none; color: var(--text); transition: border-color 0.2s, transform 0.15s; cursor: pointer; }
  .spec-card:hover { border-color: rgba(91,94,244,0.5); transform: translateY(-2px); }
  .spec-card-header { display: flex; gap: 0.9rem; align-items: flex-start; margin-bottom: 0.85rem; }
  .card-avatar { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border); flex-shrink: 0; }
  .card-avatar-placeholder { width: 52px; height: 52px; border-radius: 50%; background: #0B1740; border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-family: Georgia, serif; font-size: 1.2rem; color: var(--gold); flex-shrink: 0; }
  .card-specialty { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.09em; text-transform: uppercase; color: var(--gold); margin-bottom: 0.2rem; }
  .card-name { font-size: 0.97rem; font-weight: 600; line-height: 1.25; }
  .card-exp { font-size: 0.73rem; color: var(--muted); margin-top: 0.2rem; }
  .card-bio { font-size: 0.82rem; color: var(--muted); line-height: 1.55; margin-bottom: 0.85rem; flex: 1; }
  .card-footer { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; }
  .card-tags { display: flex; gap: 0.4rem; flex-wrap: wrap; }
  .tag { background: rgba(11,23,64,0.8); border: 1px solid var(--border); border-radius: 20px; padding: 0.2rem 0.65rem; font-size: 0.7rem; color: var(--muted); }
  .card-price { text-align: right; flex-shrink: 0; }
  .price-val { font-family: Georgia, serif; font-size: 1.1rem; }
  .price-unit { font-size: 0.7rem; color: var(--muted); display: block; }
  .card-cta { display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: var(--violet); border-top: 1px solid var(--border); padding-top: 0.75rem; font-weight: 600; }

  /* ── Skeleton ── */
  .skeleton-grid { }
  .skeleton-card { background: var(--navy-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.35rem; }
  .skeleton-header { display: flex; gap: 0.9rem; margin-bottom: 1rem; }
  .skeleton-avatar { width: 52px; height: 52px; border-radius: 50%; background: #0d1f50; flex-shrink: 0; animation: pulse 1.4s ease-in-out infinite; }
  .skeleton-lines { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; justify-content: center; }
  .skeleton-line { height: 12px; border-radius: 4px; background: #0d1f50; animation: pulse 1.4s ease-in-out infinite; }
  .skeleton-line.short { width: 60%; }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

  /* ── Error / Empty ── */
  .error-state, .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 1rem; gap: 1rem; color: var(--muted); text-align: center; }
  .btn-primary { background: var(--violet); color: #fff; border: none; border-radius: 8px; padding: 0.75rem 1.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: background 0.2s; text-decoration: none; display: inline-block; }
  .btn-primary:hover { background: #4a4de0; }
  .btn-ghost { background: none; border: 1px solid var(--border); color: var(--muted); border-radius: 8px; padding: 0.65rem 1.2rem; font-size: 0.85rem; cursor: pointer; }
  .btn-ghost:hover { border-color: var(--muted); color: var(--text); }

  @media (max-width: 600px) {
    .dir-title { font-size: 1.8rem; }
    .grid { grid-template-columns: 1fr; }
    .filters-bar { gap: 0.5rem; }
    .filter-select { font-size: 0.78rem; padding: 0.5rem 0.8rem; }
  }
`;

"use client";
import { useState, useEffect } from "react";

interface Content {
  [section: string]: { [key: string]: string };
}

const C = {
  bg: "#080F2E",
  bgCard: "#0D1A47",
  bgCardHover: "#1A2A6B",
  gold: "#C9A84C",
  goldLight: "#E8C97A",
  blue: "#5B5EF4",
  blueLight: "#7B7EF8",
  text: "#F0EDE6",
  muted: "#8898C4",
  border: "rgba(200,168,76,.12)",
  borderBlue: "rgba(91,94,244,.2)",
};

function Navbar({ cta }: { cta: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  const navLinks = [
    ["¿Cómo funciona?", "#como-funciona"],
    ["Especialistas", "#especialistas"],
    ["Precios", "#precios"],
    ["Nosotros", "#quienes-somos"],
    ["Contacto", "#contacto"],
  ];

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: scrolled ? "rgba(8,15,46,.95)" : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? `1px solid ${C.border}` : "none",
        transition: "all .3s ease",
        padding: "1rem 2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <span
        style={{
          fontFamily: "Georgia, serif",
          fontSize: "1.25rem",
          color: C.text,
        }}
      >
        Consultorio<span style={{ color: C.gold }}>24</span>
      </span>

      {/* Desktop links */}
      <div
        style={{
          display: "flex",
          gap: "2rem",
          alignItems: "center",
        }}
        className="desktop-nav"
      >
        {navLinks.map(([l, h]) => (
          <a
            key={h}
            href={h}
            style={{
              color: C.muted,
              textDecoration: "none",
              fontSize: ".85rem",
              transition: "color .2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = C.text)}
            onMouseLeave={(e) => (e.currentTarget.style.color = C.muted)}
          >
            {l}
          </a>
        ))}
        <a
          href="https://app.consultorio24.com"
          style={{
            background: C.blue,
            borderRadius: 8,
            color: "#fff",
            padding: ".5rem 1.25rem",
            textDecoration: "none",
            fontSize: ".85rem",
            fontWeight: 600,
            transition: "background .2s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = C.blueLight)
          }
          onMouseLeave={(e) => (e.currentTarget.style.background = C.blue)}
        >
          {cta}
        </a>
      </div>
    </nav>
  );
}

function Hero({ c }: { c: Record<string, string> }) {
  return (
    <section
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "8rem 2rem 4rem",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background glows */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 600,
          height: 600,
          background:
            "radial-gradient(circle, rgba(91,94,244,.15) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "30%",
          left: "20%",
          width: 300,
          height: 300,
          background:
            "radial-gradient(circle, rgba(201,168,76,.06) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", maxWidth: 780 }}>
        {/* Badge */}
        <div
          style={{
            display: "inline-block",
            background: "rgba(201,168,76,.1)",
            border: `1px solid rgba(201,168,76,.2)`,
            borderRadius: 20,
            padding: ".35rem 1rem",
            marginBottom: "1.5rem",
            color: C.gold,
            fontSize: ".75rem",
            fontWeight: 600,
            letterSpacing: ".05em",
          }}
        >
          {c.badge}
        </div>

        <h1
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "clamp(2rem, 5vw, 3.5rem)",
            fontWeight: 400,
            color: C.text,
            lineHeight: 1.2,
            margin: "0 0 1.5rem",
          }}
        >
          {c.headline?.includes("agenda y la cobranza.") ? (
            <>
              {c.headline.split("agenda y la cobranza.")[0]}
              <span style={{ color: C.gold }}>agenda y la cobranza.</span>
            </>
          ) : (
            c.headline
          )}
        </h1>

        <p
          style={{
            color: C.muted,
            fontSize: "clamp(.9rem, 2vw, 1.1rem)",
            lineHeight: 1.7,
            margin: "0 0 2.5rem",
            maxWidth: 580,
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          {c.subheadline}
        </p>

        <div
          style={{
            display: "flex",
            gap: "1rem",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <a
            href="https://app.consultorio24.com/register"
            style={{
              background: C.blue,
              borderRadius: 10,
              color: "#fff",
              padding: ".85rem 2rem",
              textDecoration: "none",
              fontSize: ".95rem",
              fontWeight: 700,
              boxShadow: "0 4px 24px rgba(91,94,244,.3)",
              transition: "all .2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow =
                "0 8px 32px rgba(91,94,244,.4)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow =
                "0 4px 24px rgba(91,94,244,.3)";
            }}
          >
            {c.cta_primary} →
          </a>
          <a
            href="#como-funciona"
            style={{
              background: "none",
              border: `1px solid ${C.border}`,
              borderRadius: 10,
              color: C.muted,
              padding: ".85rem 2rem",
              textDecoration: "none",
              fontSize: ".95rem",
              transition: "all .2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = C.text;
              e.currentTarget.style.borderColor = C.gold;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = C.muted;
              e.currentTarget.style.borderColor = C.border;
            }}
          >
            {c.cta_secondary}
          </a>
        </div>

        {/* Stats */}
        <div
          style={{
            display: "flex",
            gap: "3rem",
            justifyContent: "center",
            marginTop: "4rem",
            flexWrap: "wrap",
          }}
        >
          {[
            ["5%", "Comisión por consulta"],
            ["100%", "Online y seguro"],
            ["24/7", "Disponible siempre"],
          ].map(([n, l]) => (
            <div key={n} style={{ textAlign: "center" }}>
              <p
                style={{
                  fontFamily: "Georgia, serif",
                  fontSize: "2rem",
                  color: C.gold,
                  margin: "0 0 .25rem",
                }}
              >
                {n}
              </p>
              <p style={{ color: C.muted, fontSize: ".75rem", margin: 0 }}>
                {l}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComoFunciona({ c }: { c: Record<string, string> }) {
  const steps = [
    {
      n: "01",
      title: "Crea tu perfil",
      desc: "Registra tu especialidad, horarios y precio. En minutos tu página está lista para recibir pacientes.",
      icon: "◈",
    },
    {
      n: "02",
      title: "El paciente reserva y paga",
      desc: "Los pacientes encuentran tu perfil, eligen un horario disponible y pagan en línea de forma segura.",
      icon: "◉",
    },
    {
      n: "03",
      title: "Atiende por videollamada",
      desc: "A la hora de la cita, ambos entran a la sala de videoconferencia. Sin descargas, sin complicaciones.",
      icon: "◬",
    },
  ];

  return (
    <section
      id="como-funciona"
      style={{ padding: "6rem 2rem", maxWidth: 1100, margin: "0 auto" }}
    >
      <div style={{ textAlign: "center", marginBottom: "4rem" }}>
        <p
          style={{
            color: C.gold,
            fontSize: ".75rem",
            fontWeight: 600,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            margin: "0 0 1rem",
          }}
        >
          Proceso
        </p>
        <h2
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
            fontWeight: 400,
            color: C.text,
            margin: "0 0 1rem",
          }}
        >
          {c.headline}
        </h2>
        <p
          style={{ color: C.muted, fontSize: "1rem", maxWidth: 500, margin: "0 auto" }}
        >
          {c.subheadline}
        </p>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1.5rem",
        }}
      >
        {steps.map((s, i) => (
          <div
            key={i}
            style={{
              background: C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 12,
              padding: "2rem",
              position: "relative",
              overflow: "hidden",
              transition: "all .3s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = C.bgCardHover;
              e.currentTarget.style.borderColor = "rgba(201,168,76,.25)";
              e.currentTarget.style.transform = "translateY(-4px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = C.bgCard;
              e.currentTarget.style.borderColor = C.border;
              e.currentTarget.style.transform = "none";
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "1rem",
                right: "1.25rem",
                fontFamily: "Georgia, serif",
                fontSize: "3rem",
                color: "rgba(201,168,76,.08)",
                fontWeight: 700,
              }}
            >
              {s.n}
            </div>
            <div
              style={{ fontSize: "1.5rem", marginBottom: "1rem", color: C.gold }}
            >
              {s.icon}
            </div>
            <h3
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "1.15rem",
                fontWeight: 400,
                color: C.text,
                margin: "0 0 .75rem",
              }}
            >
              {s.title}
            </h3>
            <p
              style={{ color: C.muted, fontSize: ".85rem", lineHeight: 1.7, margin: 0 }}
            >
              {s.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Especialistas({ c }: { c: Record<string, string> }) {
  const features = [
    {
      icon: "📅",
      title: "Agenda inteligente",
      desc: "Define tus horarios una vez y deja que el sistema gestione tus reservas automáticamente.",
    },
    {
      icon: "💳",
      title: "Cobros automáticos",
      desc: "Recibe pagos con tarjeta directo a tu cuenta. Sin facturas, sin trámites, sin retrasos.",
    },
    {
      icon: "📹",
      title: "Videollamada integrada",
      desc: "Sala de videoconferencia incluida. Sin Zoom, sin Meet, sin ligas externas.",
    },
    {
      icon: "📊",
      title: "Dashboard financiero",
      desc: "Ve tus ingresos, comisiones y pagos en tiempo real desde tu panel.",
    },
    {
      icon: "🔔",
      title: "Notificaciones",
      desc: "Alertas automáticas para ti y tus pacientes: confirmación, recordatorios y más.",
    },
    {
      icon: "🔒",
      title: "Seguridad y privacidad",
      desc: "Datos cifrados, pagos seguros con Stripe y cumplimiento de estándares de salud.",
    },
  ];

  return (
    <section
      id="especialistas"
      style={{ padding: "6rem 2rem", background: "rgba(255,255,255,.015)" }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "4rem" }}>
          <p
            style={{
              color: C.gold,
              fontSize: ".75rem",
              fontWeight: 600,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              margin: "0 0 1rem",
            }}
          >
            Plataforma
          </p>
          <h2
            style={{
              fontFamily: "Georgia, serif",
              fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
              fontWeight: 400,
              color: C.text,
              margin: "0 0 1rem",
            }}
          >
            {c.headline}
          </h2>
          <p
            style={{
              color: C.muted,
              fontSize: "1rem",
              maxWidth: 500,
              margin: "0 auto",
            }}
          >
            {c.subheadline}
          </p>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "1rem",
          }}
        >
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                background: C.bgCard,
                border: `1px solid ${C.border}`,
                borderRadius: 10,
                padding: "1.5rem",
                display: "flex",
                gap: "1rem",
                alignItems: "flex-start",
                transition: "all .2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = C.borderBlue;
                e.currentTarget.style.background = C.bgCardHover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = C.border;
                e.currentTarget.style.background = C.bgCard;
              }}
            >
              <span style={{ fontSize: "1.5rem", flexShrink: 0 }}>{f.icon}</span>
              <div>
                <h3
                  style={{
                    color: C.text,
                    fontSize: ".9rem",
                    fontWeight: 600,
                    margin: "0 0 .4rem",
                  }}
                >
                  {f.title}
                </h3>
                <p
                  style={{
                    color: C.muted,
                    fontSize: ".8rem",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {f.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Precios({ c }: { c: Record<string, string> }) {
  return (
    <section id="precios" style={{ padding: "6rem 2rem" }}>
      <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center" }}>
        <p
          style={{
            color: C.gold,
            fontSize: ".75rem",
            fontWeight: 600,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            margin: "0 0 1rem",
          }}
        >
          Precios
        </p>
        <h2
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
            fontWeight: 400,
            color: C.text,
            margin: "0 0 1rem",
          }}
        >
          {c.headline}
        </h2>
        <p
          style={{
            color: C.muted,
            fontSize: "1rem",
            margin: "0 auto 3rem",
            maxWidth: 500,
          }}
        >
          {c.subheadline}
        </p>

        <div
          style={{
            background: C.bgCard,
            border: `1px solid ${C.border}`,
            borderRadius: 16,
            padding: "3rem",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Top gradient bar */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: `linear-gradient(90deg, ${C.gold}, ${C.blue})`,
            }}
          />
          <div
            style={{
              fontFamily: "Georgia, serif",
              fontSize: "5rem",
              color: C.gold,
              lineHeight: 1,
              margin: "0 0 .5rem",
            }}
          >
            5<span style={{ fontSize: "2rem" }}>%</span>
          </div>
          <p
            style={{
              color: C.text,
              fontSize: "1.1rem",
              fontWeight: 600,
              margin: "0 0 .5rem",
            }}
          >
            por consulta completada
          </p>
          <p
            style={{ color: C.muted, fontSize: ".85rem", margin: "0 0 2rem" }}
          >
            Sin mensualidades · Sin setup · Sin contratos
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: ".75rem",
              textAlign: "left",
              marginBottom: "2rem",
            }}
          >
            {[
              "Perfil público ilimitado",
              "Agenda y reservas",
              "Cobros con tarjeta",
              "Videollamada incluida",
              "Dashboard financiero",
              "Soporte por email",
            ].map((f) => (
              <div
                key={f}
                style={{
                  display: "flex",
                  gap: ".5rem",
                  alignItems: "center",
                  color: C.muted,
                  fontSize: ".82rem",
                }}
              >
                <span style={{ color: "#4ade80" }}>✓</span> {f}
              </div>
            ))}
          </div>
          <a
            href="https://app.consultorio24.com/register"
            style={{
              display: "inline-block",
              background: C.blue,
              borderRadius: 10,
              color: "#fff",
              padding: ".85rem 2.5rem",
              textDecoration: "none",
              fontSize: ".95rem",
              fontWeight: 700,
              boxShadow: "0 4px 24px rgba(91,94,244,.3)",
              transition: "all .2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 8px 32px rgba(91,94,244,.4)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 4px 24px rgba(91,94,244,.3)";
            }}
          >
            Crear mi cuenta gratis →
          </a>
        </div>
      </div>
    </section>
  );
}

function QuienesSomos({ c }: { c: Record<string, string> }) {
  return (
    <section
      id="quienes-somos"
      style={{ padding: "6rem 2rem", background: "rgba(255,255,255,.015)" }}
    >
      <div style={{ maxWidth: 800, margin: "0 auto", textAlign: "center" }}>
        <p
          style={{
            color: C.gold,
            fontSize: ".75rem",
            fontWeight: 600,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            margin: "0 0 1rem",
          }}
        >
          Nosotros
        </p>
        <h2
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
            fontWeight: 400,
            color: C.text,
            margin: "0 0 2rem",
          }}
        >
          {c.headline}
        </h2>
        <p
          style={{
            color: C.muted,
            fontSize: "1rem",
            lineHeight: 1.8,
            margin: "0 0 3rem",
          }}
        >
          {c.body}
        </p>
        <div
          style={{
            display: "flex",
            gap: "2rem",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          {[
            ["🏥", "Salud primero"],
            ["🇲🇽", "Hecho en México"],
            ["🔒", "Datos seguros"],
          ].map(([e, l]) => (
            <div
              key={l}
              style={{
                background: C.bgCard,
                border: `1px solid ${C.border}`,
                borderRadius: 10,
                padding: "1.25rem 1.75rem",
                textAlign: "center",
              }}
            >
              <p style={{ fontSize: "1.5rem", margin: "0 0 .5rem" }}>{e}</p>
              <p style={{ color: C.muted, fontSize: ".78rem", margin: 0 }}>
                {l}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contacto({ c }: { c: Record<string, string> }) {
  return (
    <section id="contacto" style={{ padding: "6rem 2rem" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
        <p
          style={{
            color: C.gold,
            fontSize: ".75rem",
            fontWeight: 600,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            margin: "0 0 1rem",
          }}
        >
          Contacto
        </p>
        <h2
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
            fontWeight: 400,
            color: C.text,
            margin: "0 0 1rem",
          }}
        >
          {c.headline}
        </h2>
        <p
          style={{ color: C.muted, fontSize: "1rem", margin: "0 0 2rem" }}
        >
          {c.subheadline}
        </p>
        <a
          href={`mailto:${c.email}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: ".5rem",
            background: C.bgCard,
            border: `1px solid ${C.border}`,
            borderRadius: 10,
            color: C.text,
            padding: "1rem 2rem",
            textDecoration: "none",
            fontSize: ".95rem",
            fontWeight: 600,
            transition: "all .2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = C.gold;
            e.currentTarget.style.color = C.gold;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = C.border;
            e.currentTarget.style.color = C.text;
          }}
        >
          ✉ {c.email}
        </a>
      </div>
    </section>
  );
}

function Footer({ tagline }: { tagline: string }) {
  return (
    <footer style={{ borderTop: `1px solid ${C.border}`, padding: "2rem" }}>
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <span style={{ fontFamily: "Georgia, serif", color: C.text }}>
          Consultorio<span style={{ color: C.gold }}>24</span>
        </span>
        <p style={{ color: C.muted, fontSize: ".78rem", margin: 0 }}>
          {tagline}
        </p>
        <div style={{ display: "flex", gap: "1.5rem" }}>
          {[
            ["Aviso de privacidad", "/privacidad"],
            ["Términos", "/terminos"],
            ["app.consultorio24.com", "https://app.consultorio24.com"],
          ].map(([l, h]) => (
            <a
              key={l}
              href={h}
              style={{
                color: C.muted,
                fontSize: ".75rem",
                textDecoration: "none",
                transition: "color .2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = C.text)}
              onMouseLeave={(e) => (e.currentTarget.style.color = C.muted)}
            >
              {l}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

export default function MarketingHome({ content }: { content: Content }) {
  const g = (s: string) => content[s] ?? {};
  return (
    <div
      style={{
        background: C.bg,
        minHeight: "100vh",
        color: C.text,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <Navbar cta={g("navbar").cta ?? "Empieza gratis"} />
      <Hero c={g("hero")} />
      <ComoFunciona c={g("como_funciona")} />
      <Especialistas c={g("especialistas")} />
      <Precios c={g("precios")} />
      <QuienesSomos c={g("quienes_somos")} />
      <Contacto c={g("contacto")} />
      <Footer tagline={g("footer").tagline ?? ""} />
    </div>
  );
}

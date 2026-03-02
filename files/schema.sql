-- ============================================================
-- CONSULTORIO24 — Esquema completo de Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ── Extensiones ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLA: specialists
-- ============================================================
CREATE TABLE IF NOT EXISTS specialists (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username            TEXT UNIQUE NOT NULL,
  full_name           TEXT NOT NULL,
  email               TEXT UNIQUE NOT NULL,
  specialty           TEXT NOT NULL,
  bio                 TEXT,
  photo_url           TEXT,
  price_per_session   NUMERIC(10,2) NOT NULL,
  currency            TEXT NOT NULL DEFAULT 'MXN',
  languages           TEXT[] NOT NULL DEFAULT '{Español}',
  years_experience    INT NOT NULL DEFAULT 0,
  cal_username        TEXT,
  stripe_account_id   TEXT,
  is_public           BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_specialists_username    ON specialists(username);
CREATE INDEX IF NOT EXISTS idx_specialists_specialty   ON specialists(specialty);
CREATE INDEX IF NOT EXISTS idx_specialists_is_public   ON specialists(is_public, is_approved);
CREATE INDEX IF NOT EXISTS idx_specialists_email       ON specialists(email);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS specialists_updated_at ON specialists;
CREATE TRIGGER specialists_updated_at
  BEFORE UPDATE ON specialists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TABLA: appointments
-- ============================================================
CREATE TABLE IF NOT EXISTS appointments (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  specialist_id               UUID NOT NULL REFERENCES specialists(id) ON DELETE RESTRICT,
  patient_email               TEXT NOT NULL,
  patient_name                TEXT NOT NULL,
  scheduled_at                TIMESTAMPTZ NOT NULL,
  duration_minutes            INT NOT NULL DEFAULT 50,
  price                       NUMERIC(10,2) NOT NULL,
  currency                    TEXT NOT NULL DEFAULT 'MXN',
  status                      TEXT NOT NULL DEFAULT 'pending_payment'
                              CHECK (status IN (
                                'pending_payment',
                                'confirmed',
                                'canceled',
                                'completed',
                                'disputed'
                              )),
  stripe_payment_intent_id    TEXT,
  stripe_checkout_session_id  TEXT,
  cal_booking_id              TEXT,
  daily_room_url              TEXT,
  canceled_at                 TIMESTAMPTZ,
  refunded                    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_specialist  ON appointments(specialist_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient     ON appointments(patient_email);
CREATE INDEX IF NOT EXISTS idx_appointments_status      ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled   ON appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_stripe_pi   ON appointments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_appointments_cal         ON appointments(cal_booking_id);
CREATE INDEX IF NOT EXISTS idx_appointments_session     ON appointments(stripe_checkout_session_id);

DROP TRIGGER IF EXISTS appointments_updated_at ON appointments;
CREATE TRIGGER appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RLS — Row Level Security
-- ============================================================
ALTER TABLE specialists   ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments  ENABLE ROW LEVEL SECURITY;

-- Cualquiera puede leer especialistas públicos/aprobados (para /directorio y /[username])
DROP POLICY IF EXISTS "specialists_public_read" ON specialists;
CREATE POLICY "specialists_public_read"
  ON specialists FOR SELECT
  USING (is_public = TRUE AND is_approved = TRUE);

-- Paciente autenticado puede ver sus propias citas
DROP POLICY IF EXISTS "appointments_patient_read" ON appointments;
CREATE POLICY "appointments_patient_read"
  ON appointments FOR SELECT
  USING (patient_email = auth.jwt() ->> 'email');

-- Especialista autenticado puede ver sus citas
DROP POLICY IF EXISTS "appointments_specialist_read" ON appointments;
CREATE POLICY "appointments_specialist_read"
  ON appointments FOR SELECT
  USING (
    specialist_id IN (
      SELECT id FROM specialists
      WHERE email = auth.jwt() ->> 'email'
    )
  );

-- ============================================================
-- VISTA: specialist_monthly_stats
-- ============================================================
CREATE OR REPLACE VIEW specialist_monthly_stats AS
SELECT
  specialist_id,
  DATE_TRUNC('month', created_at) AS month,
  COUNT(*) FILTER (WHERE status IN ('confirmed', 'completed')) AS confirmed_count,
  SUM(price) FILTER (WHERE status IN ('confirmed', 'completed')) AS total_revenue
FROM appointments
GROUP BY specialist_id, DATE_TRUNC('month', created_at);

-- ============================================================
-- FUNCIÓN: get_commission_rate
-- ============================================================
CREATE OR REPLACE FUNCTION get_commission_rate(p_specialist_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM appointments
  WHERE specialist_id = p_specialist_id
    AND status IN ('confirmed', 'completed')
    AND created_at >= DATE_TRUNC('month', NOW());

  IF v_count >= 20 THEN
    RETURN 0.043;
  ELSE
    RETURN 0.05;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- ESPECIALISTA DE PRUEBA (comentar en producción)
-- ============================================================
INSERT INTO specialists (
  username, full_name, email, specialty, bio,
  price_per_session, currency, languages, years_experience,
  cal_username, is_public, is_approved
) VALUES (
  'dra-prueba',
  'Dra. Ana Martínez',
  'dra.prueba@consultorio24.com',
  'Psicología',
  'Psicóloga clínica con enfoque cognitivo-conductual. Especialista en ansiedad, depresión y manejo del estrés. Consultas online para toda la República Mexicana.',
  900,
  'MXN',
  '{Español,Inglés}',
  12,
  'dra-ana-martinez',
  TRUE,
  TRUE
) ON CONFLICT (username) DO NOTHING;

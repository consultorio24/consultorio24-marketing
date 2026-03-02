-- ============================================================
-- CONSULTORIO24 — DATABASE SCHEMA V1
-- PostgreSQL
-- Diseñado para soportar:
--   - Máquina de estados cerrada (diagrama V1)
--   - Stripe Connect Express (comisión automática)
--   - Cal.com (agenda invisible para el especialista)
--   - Daily (videollamada + logs de asistencia)
--   - SPEI listo pero desactivado en UI
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- EXTENSIONES
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- ENUMS — Estados y tipos
-- ─────────────────────────────────────────────────────────────

-- Estado principal de la cita (máquina de estados V1)
CREATE TYPE appointment_status AS ENUM (
  'HOLD',                -- Slot retenido, esperando pago
  'PENDING_PAYMENT',     -- SPEI iniciado, esperando confirmación (TTL 45 min)
  'PAID',                -- Pago confirmado (tarjeta o SPEI)
  'IN_PROGRESS',         -- Consulta activa (primer join en Daily)
  'COMPLETED_AUTO',      -- Validada por Daily (ambos ≥ X min)
  'COMPLETED_MANUAL',    -- Override por admin/soporte
  'NO_SHOW_PATIENT',     -- Paciente no se presentó — doctor cobra
  'NO_SHOW_DOCTOR',      -- Especialista no se presentó — paciente reembolso
  'REQUIRES_REVIEW',     -- Caso gris — payout congelado
  'CANCELLED_BY_PATIENT',
  'CANCELLED_BY_DOCTOR',
  'REFUNDED',            -- Estado financiero final
  'EXPIRED'              -- Hold/pending caducó, slot liberado
);

-- Método de pago
CREATE TYPE payment_method AS ENUM (
  'CARD',   -- Tarjeta — activo V1
  'SPEI'    -- Transferencia — listo en DB, desactivado en UI V1
);

-- Estado del pago
CREATE TYPE payment_status AS ENUM (
  'PENDING',
  'PROCESSING',   -- SPEI en tránsito
  'SUCCEEDED',
  'FAILED',
  'REFUNDED',
  'PARTIALLY_REFUNDED',
  'DISPUTED'      -- Chargeback abierto
);

-- Visibilidad del perfil del especialista
CREATE TYPE visibility_mode AS ENUM (
  'PUBLIC',             -- Aparece en directorio
  'UNLISTED',           -- Solo con URL directa
  'PRIVATE_EXPIRING'    -- Link con expiración
);

-- Estado de disponibilidad del especialista
CREATE TYPE availability_status AS ENUM (
  'ACTIVE',
  'PAUSED_BY_DOCTOR',
  'PAUSED_BY_SYSTEM',   -- Sin calendario conectado o inactividad
  'SUSPENDED'           -- Por admin
);

-- KYC / onboarding Stripe Connect
CREATE TYPE kyc_status AS ENUM (
  'PENDING',
  'IN_REVIEW',
  'VERIFIED',
  'REJECTED'
);

-- Rol del participante en Daily
CREATE TYPE daily_participant_role AS ENUM (
  'DOCTOR',
  'PATIENT'
);

-- Tipo de evento en el log de auditoría
CREATE TYPE audit_event_type AS ENUM (
  -- Cal.com
  'CAL_BOOKING_CREATED',
  'CAL_BOOKING_CANCELLED',
  'CAL_BOOKING_RESCHEDULED',
  -- Stripe
  'STRIPE_CARD_PAID',
  'STRIPE_SPEI_PENDING',
  'STRIPE_SPEI_PAID',
  'STRIPE_PAYMENT_FAILED',
  'STRIPE_REFUND_SUCCEEDED',
  'STRIPE_CHARGEBACK_OPENED',
  -- Daily
  'DAILY_ROOM_CREATED',
  'DAILY_PARTICIPANT_JOINED',
  'DAILY_PARTICIPANT_LEFT',
  'DAILY_MEETING_ENDED',
  -- Internos
  'HOLD_STARTED',
  'HOLD_EXPIRED',
  'PENDING_PAYMENT_EXPIRED',
  'PATIENT_CANCEL_REQUESTED',
  'DOCTOR_CANCEL_REQUESTED',
  'AUTO_EVALUATION_RUN',
  'ADMIN_OVERRIDE_COMPLETED',
  'ADMIN_OVERRIDE_NO_SHOW_DOCTOR',
  'ADMIN_OVERRIDE_NO_SHOW_PATIENT',
  'ADMIN_MARK_REQUIRES_REVIEW',
  'PAYOUT_RELEASED',
  'PAYOUT_HELD',
  'STATE_TRANSITION'
);

-- ─────────────────────────────────────────────────────────────
-- TABLA: specialists (Especialistas)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE specialists (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Datos personales
  email                 VARCHAR(255) NOT NULL UNIQUE,
  first_name            VARCHAR(100) NOT NULL,
  last_name             VARCHAR(100) NOT NULL,
  specialty             VARCHAR(200),
  bio                   TEXT,
  phone_whatsapp        VARCHAR(30),
  profile_photo_url     TEXT,
  
  -- URL pública del perfil
  slug                  VARCHAR(100) UNIQUE,   -- consultorio24.com/dr/slug
  
  -- Configuración de visibilidad
  visibility_mode       visibility_mode NOT NULL DEFAULT 'UNLISTED',
  availability_status   availability_status NOT NULL DEFAULT 'PAUSED_BY_SYSTEM',
  
  -- Configuración de precios
  consultation_price_mxn  NUMERIC(10,2) NOT NULL DEFAULT 0,
  fee_pass_through        BOOLEAN NOT NULL DEFAULT FALSE,
  -- FALSE = especialista absorbe fee de Stripe
  -- TRUE  = fee se añade al precio del paciente
  
  -- Stripe Connect
  stripe_account_id     VARCHAR(100) UNIQUE,   -- acct_xxx
  kyc_status            kyc_status NOT NULL DEFAULT 'PENDING',
  stripe_payouts_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  
  -- Cal.com (invisible para el especialista)
  cal_user_id           VARCHAR(100),
  cal_event_type_id     VARCHAR(100),
  cal_api_key           TEXT,                  -- key del especialista en Cal (si aplica)
  
  -- Formulario de reserva personalizado
  booking_fields        JSONB DEFAULT '[]',
  -- Ejemplo: [{"name":"tipo_paciente","label":"¿Eres paciente nuevo?","type":"select","required":true,"options":["Nuevo","Recurrente"]}]
  
  -- Contador de consultas del mes (para descuento automático 4.3%)
  consultations_current_month  INTEGER NOT NULL DEFAULT 0,
  consultations_month_year     CHAR(7),         -- "2025-01" para reset mensual
  
  -- Configuración de cancelación
  allow_patient_cancel_override BOOLEAN NOT NULL DEFAULT FALSE,
  -- Si TRUE, el especialista puede autorizar cancelaciones tardías caso por caso
  
  -- Link privado con expiración
  private_link_token    VARCHAR(100),
  private_link_expires_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at            TIMESTAMPTZ          -- soft delete
);

CREATE INDEX idx_specialists_slug ON specialists(slug);
CREATE INDEX idx_specialists_stripe_account ON specialists(stripe_account_id);
CREATE INDEX idx_specialists_visibility ON specialists(visibility_mode, availability_status);

-- ─────────────────────────────────────────────────────────────
-- TABLA: patients (Pacientes / Guests)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE patients (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  email             VARCHAR(255) NOT NULL,
  first_name        VARCHAR(100),
  last_name         VARCHAR(100),
  phone_whatsapp    VARCHAR(30),
  
  -- Un paciente puede reservar como guest (sin cuenta)
  -- is_guest = TRUE significa que no tiene password
  is_guest          BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash     TEXT,
  
  -- Auth OTP
  otp_code          VARCHAR(10),
  otp_expires_at    TIMESTAMPTZ,
  
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  UNIQUE(email)
);

CREATE INDEX idx_patients_email ON patients(email);

-- ─────────────────────────────────────────────────────────────
-- TABLA: appointments (Citas — fuente de verdad)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE appointments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Relaciones
  specialist_id         UUID NOT NULL REFERENCES specialists(id),
  patient_id            UUID REFERENCES patients(id),  -- NULL si guest sin cuenta
  patient_email         VARCHAR(255) NOT NULL,         -- siempre guardado
  patient_name          VARCHAR(200) NOT NULL,
  
  -- Estado (máquina de estados V1)
  status                appointment_status NOT NULL DEFAULT 'HOLD',
  previous_status       appointment_status,            -- útil para auditoría
  
  -- Timing
  start_time            TIMESTAMPTZ NOT NULL,
  end_time              TIMESTAMPTZ NOT NULL,
  duration_minutes      INTEGER NOT NULL DEFAULT 30,
  
  -- TTLs
  hold_expires_at       TIMESTAMPTZ,                  -- HOLD_TTL (10-15 min tarjeta)
  pending_payment_expires_at TIMESTAMPTZ,             -- SPEI TTL (45 min)
  
  -- Precios (snapshot al momento de reservar — nunca cambian)
  price_mxn             NUMERIC(10,2) NOT NULL,       -- precio base de la consulta
  platform_fee_pct      NUMERIC(5,4) NOT NULL,        -- 0.0500 o 0.0430
  platform_fee_mxn      NUMERIC(10,2) NOT NULL,       -- comisión calculada
  platform_fee_min_mxn  NUMERIC(10,2) NOT NULL DEFAULT 45.00,
  stripe_fee_mxn        NUMERIC(10,2),                -- fee de Stripe (tarjeta o SPEI)
  total_charged_mxn     NUMERIC(10,2) NOT NULL,       -- lo que paga el paciente
  specialist_payout_mxn NUMERIC(10,2) NOT NULL,       -- lo que recibe el especialista
  
  -- Método de pago
  payment_method        payment_method,               -- NULL hasta que el paciente elige
  fee_passed_to_patient BOOLEAN NOT NULL DEFAULT FALSE,
  
  -- Cal.com
  cal_booking_id        VARCHAR(100) UNIQUE,
  cal_booking_uid       VARCHAR(100),
  
  -- Formulario de reserva (respuestas del paciente)
  booking_responses     JSONB DEFAULT '{}',
  
  -- Archivos subidos por el paciente
  -- Guardamos referencias, los archivos van en storage (S3/similar)
  attached_files        JSONB DEFAULT '[]',
  -- [{"name":"resultados.pdf","url":"https://...","size_bytes":204800,"uploaded_at":"..."}]
  
  -- Daily.co
  daily_room_name       VARCHAR(200),
  daily_room_url        TEXT,
  daily_room_created_at TIMESTAMPTZ,
  
  -- Tokens de acceso a la sala (expirables)
  doctor_access_token   TEXT,
  patient_access_token  TEXT,
  access_token_expires_at TIMESTAMPTZ,
  
  -- Evaluación de asistencia (post-consulta)
  payout_eligible       BOOLEAN,                      -- NULL hasta evaluación
  evaluation_run_at     TIMESTAMPTZ,
  evaluation_notes      TEXT,
  
  -- No-show / revisión
  requires_review_reason TEXT,
  admin_override_by     UUID,                         -- user_id del admin
  admin_override_at     TIMESTAMPTZ,
  admin_override_notes  TEXT,
  
  -- Stripe payout
  payout_released_at    TIMESTAMPTZ,
  payout_stripe_transfer_id VARCHAR(100),
  
  -- Chargeback
  chargeback_opened_at  TIMESTAMPTZ,
  chargeback_dispute_id VARCHAR(100),
  
  -- Timestamps
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT chk_end_after_start CHECK (end_time > start_time),
  CONSTRAINT chk_price_positive  CHECK (price_mxn > 0),
  CONSTRAINT chk_fee_min         CHECK (platform_fee_mxn >= 45.00)
);

CREATE INDEX idx_appointments_specialist    ON appointments(specialist_id);
CREATE INDEX idx_appointments_patient       ON appointments(patient_id);
CREATE INDEX idx_appointments_status        ON appointments(status);
CREATE INDEX idx_appointments_start_time    ON appointments(start_time);
CREATE INDEX idx_appointments_cal_booking   ON appointments(cal_booking_id);
CREATE INDEX idx_appointments_payout        ON appointments(payout_eligible, payout_released_at);

-- ─────────────────────────────────────────────────────────────
-- TABLA: payments (Pagos)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id        UUID NOT NULL REFERENCES appointments(id),
  
  status                payment_status NOT NULL DEFAULT 'PENDING',
  method                payment_method NOT NULL,
  
  -- Stripe
  stripe_payment_intent_id    VARCHAR(200) UNIQUE,
  stripe_checkout_session_id  VARCHAR(200),
  stripe_charge_id            VARCHAR(200),
  
  -- Montos
  amount_mxn            NUMERIC(10,2) NOT NULL,
  stripe_fee_mxn        NUMERIC(10,2),
  net_mxn               NUMERIC(10,2),
  
  -- SPEI específico
  spei_clabe            VARCHAR(20),
  spei_reference        VARCHAR(50),
  spei_bank_name        VARCHAR(100),
  spei_expires_at       TIMESTAMPTZ,
  
  -- Refund
  refund_id             VARCHAR(200),
  refunded_amount_mxn   NUMERIC(10,2),
  refunded_at           TIMESTAMPTZ,
  refund_reason         TEXT,
  
  -- Webhook
  last_webhook_event    VARCHAR(100),
  last_webhook_at       TIMESTAMPTZ,
  
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_appointment      ON payments(appointment_id);
CREATE INDEX idx_payments_stripe_pi        ON payments(stripe_payment_intent_id);
CREATE INDEX idx_payments_status           ON payments(status);

-- ─────────────────────────────────────────────────────────────
-- TABLA: daily_sessions (Logs de Daily — árbitro de asistencia)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE daily_sessions (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id        UUID NOT NULL REFERENCES appointments(id),
  
  room_name             VARCHAR(200) NOT NULL,
  
  -- Participante
  participant_role      daily_participant_role NOT NULL,
  participant_id        VARCHAR(200),              -- Daily session ID
  participant_name      VARCHAR(200),
  
  -- Timing
  joined_at             TIMESTAMPTZ,
  left_at               TIMESTAMPTZ,
  duration_seconds      INTEGER GENERATED ALWAYS AS (
    CASE
      WHEN joined_at IS NOT NULL AND left_at IS NOT NULL
      THEN EXTRACT(EPOCH FROM (left_at - joined_at))::INTEGER
      ELSE NULL
    END
  ) STORED,
  
  -- Raw webhook payload (para auditoría)
  raw_payload           JSONB,
  
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_daily_sessions_appointment ON daily_sessions(appointment_id);
CREATE INDEX idx_daily_sessions_room        ON daily_sessions(room_name);

-- ─────────────────────────────────────────────────────────────
-- TABLA: audit_log (Log inmutable de todos los eventos)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE audit_log (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id    UUID REFERENCES appointments(id),
  
  event_type        audit_event_type NOT NULL,
  
  -- Estado antes y después (para transiciones)
  from_status       appointment_status,
  to_status         appointment_status,
  
  -- Quién disparó el evento
  triggered_by      VARCHAR(50),  -- 'system', 'webhook_stripe', 'webhook_cal', 'webhook_daily', 'admin', 'patient', 'doctor'
  triggered_by_id   UUID,         -- user/admin id si aplica
  
  -- Metadata del evento
  metadata          JSONB DEFAULT '{}',
  -- Ejemplo: {"stripe_event_id":"evt_xxx","amount":80000,"reason":"cancelacion_paciente"}
  
  -- Timestamp inmutable
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_appointment ON audit_log(appointment_id);
CREATE INDEX idx_audit_log_event_type  ON audit_log(event_type);
CREATE INDEX idx_audit_log_created_at  ON audit_log(created_at);

-- ─────────────────────────────────────────────────────────────
-- TABLA: webhook_events (Idempotencia de webhooks)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE webhook_events (
  id                VARCHAR(200) PRIMARY KEY,  -- Stripe event ID / Cal webhook ID / Daily ID
  source            VARCHAR(50) NOT NULL,       -- 'stripe', 'cal', 'daily'
  event_type        VARCHAR(100) NOT NULL,
  processed         BOOLEAN NOT NULL DEFAULT FALSE,
  processed_at      TIMESTAMPTZ,
  error             TEXT,
  raw_payload       JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- TABLA: admin_users (Panel de administración)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE admin_users (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  name            VARCHAR(200),
  role            VARCHAR(50) NOT NULL DEFAULT 'support',  -- 'super_admin', 'support'
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- TABLA: support_tickets (Para REQUIRES_REVIEW y excepciones)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE support_tickets (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id  UUID NOT NULL REFERENCES appointments(id),
  created_by      VARCHAR(50) NOT NULL,  -- 'system', 'patient', 'doctor'
  reason          TEXT NOT NULL,
  status          VARCHAR(50) NOT NULL DEFAULT 'open',  -- 'open', 'in_review', 'resolved'
  resolution      TEXT,
  resolved_by     UUID REFERENCES admin_users(id),
  resolved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- FUNCIÓN: Trigger para updated_at automático
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_specialists_updated_at
  BEFORE UPDATE ON specialists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────
-- FUNCIÓN: Calcular comisión (regla de negocio central)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION calculate_platform_fee(
  p_price_mxn         NUMERIC,
  p_consultations_month INTEGER
)
RETURNS TABLE(
  fee_pct         NUMERIC,
  fee_mxn         NUMERIC,
  specialist_gets NUMERIC
) AS $$
DECLARE
  v_pct     NUMERIC;
  v_fee     NUMERIC;
  v_min_fee NUMERIC := 45.00;
BEGIN
  -- 4.3% automático si ≥20 consultas en el mes
  IF p_consultations_month >= 20 THEN
    v_pct := 0.0430;
  ELSE
    v_pct := 0.0500;
  END IF;
  
  v_fee := GREATEST(p_price_mxn * v_pct, v_min_fee);
  
  RETURN QUERY SELECT
    v_pct,
    ROUND(v_fee, 2),
    ROUND(p_price_mxn - v_fee, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ─────────────────────────────────────────────────────────────
-- FUNCIÓN: Validar transición de estado (máquina de estados)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_valid_transition(
  p_from appointment_status,
  p_to   appointment_status
)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN CASE
    -- Desde HOLD
    WHEN p_from = 'HOLD' AND p_to = 'PAID'                  THEN TRUE  -- tarjeta pagada
    WHEN p_from = 'HOLD' AND p_to = 'PENDING_PAYMENT'        THEN TRUE  -- SPEI iniciado
    WHEN p_from = 'HOLD' AND p_to = 'EXPIRED'                THEN TRUE  -- TTL expiró
    WHEN p_from = 'HOLD' AND p_to = 'CANCELLED_BY_PATIENT'   THEN TRUE  -- canceló antes de pagar
    -- Desde PENDING_PAYMENT (SPEI)
    WHEN p_from = 'PENDING_PAYMENT' AND p_to = 'PAID'        THEN TRUE  -- SPEI confirmado
    WHEN p_from = 'PENDING_PAYMENT' AND p_to = 'EXPIRED'     THEN TRUE  -- TTL 45 min
    -- Desde PAID
    WHEN p_from = 'PAID' AND p_to = 'IN_PROGRESS'            THEN TRUE  -- primer join Daily
    WHEN p_from = 'PAID' AND p_to = 'CANCELLED_BY_PATIENT'   THEN TRUE  -- ≥6h antes
    WHEN p_from = 'PAID' AND p_to = 'CANCELLED_BY_DOCTOR'    THEN TRUE
    WHEN p_from = 'PAID' AND p_to = 'NO_SHOW_PATIENT'        THEN TRUE  -- evaluación auto
    WHEN p_from = 'PAID' AND p_to = 'NO_SHOW_DOCTOR'         THEN TRUE  -- evaluación auto
    WHEN p_from = 'PAID' AND p_to = 'REQUIRES_REVIEW'        THEN TRUE
    WHEN p_from = 'PAID' AND p_to = 'COMPLETED_AUTO'         THEN TRUE  -- edge: evaluación sin IN_PROGRESS
    -- Desde IN_PROGRESS
    WHEN p_from = 'IN_PROGRESS' AND p_to = 'COMPLETED_AUTO'  THEN TRUE
    WHEN p_from = 'IN_PROGRESS' AND p_to = 'NO_SHOW_PATIENT' THEN TRUE
    WHEN p_from = 'IN_PROGRESS' AND p_to = 'NO_SHOW_DOCTOR'  THEN TRUE
    WHEN p_from = 'IN_PROGRESS' AND p_to = 'REQUIRES_REVIEW' THEN TRUE
    -- Desde REQUIRES_REVIEW (solo admin)
    WHEN p_from = 'REQUIRES_REVIEW' AND p_to = 'COMPLETED_MANUAL'  THEN TRUE
    WHEN p_from = 'REQUIRES_REVIEW' AND p_to = 'NO_SHOW_PATIENT'   THEN TRUE
    WHEN p_from = 'REQUIRES_REVIEW' AND p_to = 'NO_SHOW_DOCTOR'    THEN TRUE
    -- Desde CANCELLED_* → REFUNDED
    WHEN p_from = 'CANCELLED_BY_PATIENT' AND p_to = 'REFUNDED'     THEN TRUE
    WHEN p_from = 'CANCELLED_BY_DOCTOR'  AND p_to = 'REFUNDED'     THEN TRUE
    WHEN p_from = 'NO_SHOW_DOCTOR'       AND p_to = 'REFUNDED'     THEN TRUE
    -- Todo lo demás es inválido
    ELSE FALSE
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ─────────────────────────────────────────────────────────────
-- FUNCIÓN: Transicionar estado con validación + audit log
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION transition_appointment(
  p_appointment_id  UUID,
  p_to_status       appointment_status,
  p_triggered_by    VARCHAR,
  p_triggered_by_id UUID DEFAULT NULL,
  p_metadata        JSONB DEFAULT '{}'
)
RETURNS appointments AS $$
DECLARE
  v_appt      appointments;
  v_from      appointment_status;
BEGIN
  -- Bloquear el registro para evitar race conditions
  SELECT * INTO v_appt
  FROM appointments
  WHERE id = p_appointment_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Appointment % not found', p_appointment_id;
  END IF;
  
  v_from := v_appt.status;
  
  -- Validar que la transición es permitida
  IF NOT is_valid_transition(v_from, p_to_status) THEN
    RAISE EXCEPTION 'Transición inválida: % → % (appointment: %)',
      v_from, p_to_status, p_appointment_id;
  END IF;
  
  -- Actualizar estado
  UPDATE appointments
  SET
    previous_status = v_from,
    status          = p_to_status,
    -- Calcular payout_eligible automáticamente
    payout_eligible = CASE
      WHEN p_to_status IN ('COMPLETED_AUTO', 'COMPLETED_MANUAL', 'NO_SHOW_PATIENT') THEN TRUE
      WHEN p_to_status IN ('NO_SHOW_DOCTOR', 'REFUNDED', 'CANCELLED_BY_PATIENT',
                           'CANCELLED_BY_DOCTOR', 'EXPIRED')                        THEN FALSE
      ELSE payout_eligible  -- mantener si es estado intermedio
    END,
    evaluation_run_at = CASE
      WHEN p_to_status IN ('COMPLETED_AUTO','NO_SHOW_PATIENT','NO_SHOW_DOCTOR','REQUIRES_REVIEW')
      THEN NOW()
      ELSE evaluation_run_at
    END,
    updated_at = NOW()
  WHERE id = p_appointment_id
  RETURNING * INTO v_appt;
  
  -- Registrar en audit_log (inmutable)
  INSERT INTO audit_log (
    appointment_id, event_type,
    from_status, to_status,
    triggered_by, triggered_by_id,
    metadata
  ) VALUES (
    p_appointment_id, 'STATE_TRANSITION',
    v_from, p_to_status,
    p_triggered_by, p_triggered_by_id,
    p_metadata
  );
  
  RETURN v_appt;
END;
$$ LANGUAGE plpgsql;

-- ─────────────────────────────────────────────────────────────
-- FUNCIÓN: Evaluar asistencia post-consulta (AUTO_EVALUATION_RUN)
-- Llamar después del end_time + 30 min via cron job
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_auto_evaluation(
  p_appointment_id UUID,
  p_min_minutes    INTEGER DEFAULT 6
)
RETURNS appointment_status AS $$
DECLARE
  v_appt              appointments;
  v_doctor_secs       INTEGER := 0;
  v_patient_secs      INTEGER := 0;
  v_min_secs          INTEGER;
  v_new_status        appointment_status;
  v_notes             TEXT;
BEGIN
  SELECT * INTO v_appt FROM appointments WHERE id = p_appointment_id;
  
  IF v_appt.status NOT IN ('PAID', 'IN_PROGRESS') THEN
    RAISE EXCEPTION 'Auto-evaluation solo aplica a PAID o IN_PROGRESS, estado actual: %', v_appt.status;
  END IF;
  
  v_min_secs := p_min_minutes * 60;
  
  -- Sumar tiempo total por rol (puede haber múltiples sesiones por reconexiones)
  SELECT COALESCE(SUM(duration_seconds), 0)
  INTO v_doctor_secs
  FROM daily_sessions
  WHERE appointment_id = p_appointment_id
    AND participant_role = 'DOCTOR';
    
  SELECT COALESCE(SUM(duration_seconds), 0)
  INTO v_patient_secs
  FROM daily_sessions
  WHERE appointment_id = p_appointment_id
    AND participant_role = 'PATIENT';
  
  -- Reglas de evaluación
  IF v_doctor_secs >= v_min_secs AND v_patient_secs >= v_min_secs THEN
    -- Ambos presentes — consulta válida
    v_new_status := 'COMPLETED_AUTO';
    v_notes := format('Doctor: %s seg, Paciente: %s seg. Umbral: %s seg.',
                      v_doctor_secs, v_patient_secs, v_min_secs);
                      
  ELSIF v_doctor_secs < 60 AND v_patient_secs >= 60 THEN
    -- Especialista no se presentó
    v_new_status := 'NO_SHOW_DOCTOR';
    v_notes := format('Doctor solo estuvo %s seg. Paciente: %s seg.',
                      v_doctor_secs, v_patient_secs);
                      
  ELSIF v_patient_secs < 60 AND v_doctor_secs >= v_min_secs THEN
    -- Paciente no se presentó
    v_new_status := 'NO_SHOW_PATIENT';
    v_notes := format('Paciente solo estuvo %s seg. Doctor: %s seg.',
                      v_patient_secs, v_doctor_secs);
                      
  ELSE
    -- Caso gris — revisión manual
    v_new_status := 'REQUIRES_REVIEW';
    v_notes := format('Evidencia insuficiente. Doctor: %s seg, Paciente: %s seg. Umbral: %s seg.',
                      v_doctor_secs, v_patient_secs, v_min_secs);
  END IF;
  
  -- Ejecutar transición
  PERFORM transition_appointment(
    p_appointment_id,
    v_new_status,
    'system',
    NULL,
    jsonb_build_object(
      'event', 'AUTO_EVALUATION_RUN',
      'doctor_seconds', v_doctor_secs,
      'patient_seconds', v_patient_secs,
      'min_seconds', v_min_secs,
      'notes', v_notes
    )
  );
  
  -- Actualizar notas de evaluación
  UPDATE appointments
  SET evaluation_notes = v_notes
  WHERE id = p_appointment_id;
  
  -- Si es REQUIRES_REVIEW, crear ticket de soporte automáticamente
  IF v_new_status = 'REQUIRES_REVIEW' THEN
    INSERT INTO support_tickets (appointment_id, created_by, reason)
    VALUES (p_appointment_id, 'system', v_notes);
  END IF;
  
  RETURN v_new_status;
END;
$$ LANGUAGE plpgsql;

-- ─────────────────────────────────────────────────────────────
-- VISTA: appointments_full (para el dashboard del especialista)
-- ─────────────────────────────────────────────────────────────
CREATE VIEW appointments_full AS
SELECT
  a.*,
  s.first_name  || ' ' || s.last_name AS specialist_name,
  s.specialty,
  s.slug        AS specialist_slug,
  s.stripe_account_id,
  p.status      AS payment_status,
  p.method      AS payment_method_used,
  p.stripe_payment_intent_id,
  -- Tiempo en Daily por rol
  COALESCE((
    SELECT SUM(duration_seconds)
    FROM daily_sessions ds
    WHERE ds.appointment_id = a.id AND ds.participant_role = 'DOCTOR'
  ), 0) AS doctor_total_seconds,
  COALESCE((
    SELECT SUM(duration_seconds)
    FROM daily_sessions ds
    WHERE ds.appointment_id = a.id AND ds.participant_role = 'PATIENT'
  ), 0) AS patient_total_seconds
FROM appointments a
LEFT JOIN specialists s ON a.specialist_id = s.id
LEFT JOIN payments p    ON p.appointment_id = a.id;

-- ─────────────────────────────────────────────────────────────
-- VISTA: payout_queue (para el proceso de pagos del viernes)
-- ─────────────────────────────────────────────────────────────
CREATE VIEW payout_queue AS
SELECT
  a.id                      AS appointment_id,
  a.specialist_id,
  s.stripe_account_id,
  s.first_name || ' ' || s.last_name AS specialist_name,
  a.status,
  a.start_time,
  a.specialist_payout_mxn,
  a.payout_eligible,
  a.payout_released_at,
  a.chargeback_opened_at
FROM appointments a
JOIN specialists s ON a.specialist_id = s.id
WHERE
  a.payout_eligible = TRUE
  AND a.payout_released_at IS NULL
  AND a.chargeback_opened_at IS NULL
  AND s.stripe_payouts_enabled = TRUE;

-- ─────────────────────────────────────────────────────────────
-- DATOS SEMILLA: Constantes del sistema
-- ─────────────────────────────────────────────────────────────
-- (En el backend estas viven como variables de entorno / config)
-- PLATFORM_FEE_DEFAULT     = 0.0500  (5%)
-- PLATFORM_FEE_VOLUME      = 0.0430  (4.3% si >= 20 consultas/mes)
-- PLATFORM_FEE_MIN_MXN     = 45.00
-- HOLD_TTL_MINUTES_CARD    = 15
-- HOLD_TTL_MINUTES_SPEI    = 45      (desactivado en UI V1, listo en DB)
-- DAILY_MIN_MINUTES        = 6
-- CANCEL_WINDOW_HOURS      = 6
-- PAYOUT_DAY               = 'FRIDAY'
-- ROOM_OPEN_BEFORE_MINUTES = 5

COMMENT ON TABLE appointments   IS 'Fuente de verdad. Máquina de estados V1 cerrada.';
COMMENT ON TABLE daily_sessions IS 'Árbitro de asistencia. Alimentado por webhooks de Daily.co.';
COMMENT ON TABLE audit_log      IS 'Log inmutable. Nunca se borra ni modifica.';
COMMENT ON TABLE webhook_events IS 'Idempotencia. Evita procesar el mismo webhook dos veces.';
COMMENT ON FUNCTION run_auto_evaluation IS 'Llamar via cron job a end_time + 30 min.';
COMMENT ON FUNCTION transition_appointment IS 'Única forma permitida de cambiar estado. Siempre valida y registra.';

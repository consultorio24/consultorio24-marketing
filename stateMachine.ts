// ============================================================
// CONSULTORIO24 — STATE MACHINE V1
// TypeScript — Backend (Node.js / Next.js API)
//
// Esta es la única fuente de verdad para transiciones de estado.
// NUNCA cambiar un estado de cita fuera de esta clase.
// ============================================================

// ─── TIPOS ───────────────────────────────────────────────────

export type AppointmentStatus =
  | 'HOLD'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'IN_PROGRESS'
  | 'COMPLETED_AUTO'
  | 'COMPLETED_MANUAL'
  | 'NO_SHOW_PATIENT'
  | 'NO_SHOW_DOCTOR'
  | 'REQUIRES_REVIEW'
  | 'CANCELLED_BY_PATIENT'
  | 'CANCELLED_BY_DOCTOR'
  | 'REFUNDED'
  | 'EXPIRED';

export type PaymentMethod = 'CARD' | 'SPEI';

export type TriggeredBy =
  | 'system'
  | 'webhook_stripe'
  | 'webhook_cal'
  | 'webhook_daily'
  | 'admin'
  | 'patient'
  | 'doctor';

export interface TransitionResult {
  success:      boolean;
  appointment:  AppointmentRecord;
  previousStatus: AppointmentStatus;
  newStatus:    AppointmentStatus;
  payoutEligible: boolean | null;
  actions:      PostTransitionAction[];
}

export interface PostTransitionAction {
  type: 'SEND_EMAIL'
      | 'SEND_WHATSAPP'
      | 'CREATE_DAILY_ROOM'
      | 'ISSUE_REFUND'
      | 'RELEASE_SLOT'
      | 'FREEZE_PAYOUT'
      | 'OPEN_SUPPORT_TICKET'
      | 'NOTIFY_ADMIN'
      | 'UPDATE_SPECIALIST_COUNTER';
  payload: Record<string, unknown>;
}

export interface AppointmentRecord {
  id:                     string;
  specialistId:           string;
  patientEmail:           string;
  patientName:            string;
  status:                 AppointmentStatus;
  startTime:              Date;
  endTime:                Date;
  priceMxn:               number;
  platformFeeMxn:         number;
  totalChargedMxn:        number;
  specialistPayoutMxn:    number;
  paymentMethod?:         PaymentMethod;
  payoutEligible?:        boolean;
  holdExpiresAt?:         Date;
  pendingPaymentExpiresAt?: Date;
  dailyRoomName?:         string;
  dailyRoomUrl?:          string;
}

// ─── CONSTANTES DEL SISTEMA ──────────────────────────────────

export const CONFIG = {
  PLATFORM_FEE_DEFAULT:      0.0500,   // 5%
  PLATFORM_FEE_VOLUME:       0.0430,   // 4.3% si >= 20 consultas/mes
  PLATFORM_FEE_VOLUME_MIN:   20,       // consultas para activar descuento
  PLATFORM_FEE_MIN_MXN:      45.00,    // comisión mínima
  HOLD_TTL_MINUTES_CARD:     15,       // minutos para expirar hold con tarjeta
  HOLD_TTL_MINUTES_SPEI:     45,       // minutos para expirar SPEI (V1: desactivado en UI)
  DAILY_MIN_MINUTES:         6,        // minutos mínimos para consulta válida
  CANCEL_WINDOW_HOURS:       6,        // horas antes para cancelar gratis
  ROOM_OPEN_BEFORE_MINUTES:  5,        // minutos antes de abrir sala
  PAYOUT_DAY:                'FRIDAY', // día de payout
} as const;

// ─── MAPA DE TRANSICIONES VÁLIDAS ────────────────────────────
// La máquina de estados V1 es CERRADA.
// Si una transición no está aquí, NO existe.

const VALID_TRANSITIONS: Partial<Record<AppointmentStatus, AppointmentStatus[]>> = {
  HOLD: [
    'PAID',                // tarjeta pagada
    'PENDING_PAYMENT',     // SPEI iniciado
    'EXPIRED',             // TTL expiró
    'CANCELLED_BY_PATIENT',
  ],
  PENDING_PAYMENT: [
    'PAID',                // SPEI confirmado
    'EXPIRED',             // TTL 45 min
  ],
  PAID: [
    'IN_PROGRESS',         // primer join en Daily
    'CANCELLED_BY_PATIENT',// ≥ 6h antes
    'CANCELLED_BY_DOCTOR',
    'NO_SHOW_PATIENT',     // evaluación automática
    'NO_SHOW_DOCTOR',      // evaluación automática
    'REQUIRES_REVIEW',     // caso gris
    'COMPLETED_AUTO',      // edge: sin IN_PROGRESS registrado
  ],
  IN_PROGRESS: [
    'COMPLETED_AUTO',
    'NO_SHOW_PATIENT',
    'NO_SHOW_DOCTOR',
    'REQUIRES_REVIEW',
  ],
  REQUIRES_REVIEW: [
    'COMPLETED_MANUAL',    // solo admin
    'NO_SHOW_PATIENT',     // solo admin
    'NO_SHOW_DOCTOR',      // solo admin
  ],
  CANCELLED_BY_PATIENT: ['REFUNDED'],
  CANCELLED_BY_DOCTOR:  ['REFUNDED'],
  NO_SHOW_DOCTOR:       ['REFUNDED'],
  // Estados finales — sin transiciones
  COMPLETED_AUTO:    [],
  COMPLETED_MANUAL:  [],
  NO_SHOW_PATIENT:   [],
  REFUNDED:          [],
  EXPIRED:           [],
};

// ─── ESTADOS CON PAYOUT ELIGIBLE ────────────────────────────

const PAYOUT_ELIGIBLE_STATES: AppointmentStatus[] = [
  'COMPLETED_AUTO',
  'COMPLETED_MANUAL',
  'NO_SHOW_PATIENT',
];

const PAYOUT_INELIGIBLE_STATES: AppointmentStatus[] = [
  'NO_SHOW_DOCTOR',
  'REFUNDED',
  'CANCELLED_BY_PATIENT',
  'CANCELLED_BY_DOCTOR',
  'EXPIRED',
];

// ─── ACCIONES POST-TRANSICIÓN ────────────────────────────────
// Qué debe hacer el sistema después de cada transición

function getPostTransitionActions(
  from: AppointmentStatus,
  to: AppointmentStatus,
  appt: AppointmentRecord
): PostTransitionAction[] {
  const actions: PostTransitionAction[] = [];

  switch (to) {

    case 'PAID':
      // 1. Crear sala en Daily
      actions.push({
        type: 'CREATE_DAILY_ROOM',
        payload: { appointmentId: appt.id, startTime: appt.startTime }
      });
      // 2. Confirmar al paciente
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: appt.patientEmail,
          template: 'BOOKING_CONFIRMED',
          data: { appointmentId: appt.id, startTime: appt.startTime, specialistId: appt.specialistId }
        }
      });
      // 3. Notificar al especialista
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: 'specialist',
          template: 'NEW_BOOKING',
          data: { appointmentId: appt.id, patientName: appt.patientName, startTime: appt.startTime }
        }
      });
      break;

    case 'EXPIRED':
      actions.push({
        type: 'RELEASE_SLOT',
        payload: { appointmentId: appt.id, calBookingId: appt.id }
      });
      if (from === 'PENDING_PAYMENT') {
        actions.push({
          type: 'SEND_EMAIL',
          payload: {
            to: appt.patientEmail,
            template: 'SPEI_EXPIRED',
            data: { appointmentId: appt.id }
          }
        });
      }
      break;

    case 'CANCELLED_BY_PATIENT':
    case 'CANCELLED_BY_DOCTOR':
      // Solo emitir refund si venía de PAID
      if (from === 'PAID') {
        actions.push({
          type: 'ISSUE_REFUND',
          payload: {
            appointmentId: appt.id,
            amountMxn: appt.totalChargedMxn,
            reason: to === 'CANCELLED_BY_PATIENT' ? 'patient_cancel' : 'doctor_cancel'
          }
        });
      }
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: appt.patientEmail,
          template: to === 'CANCELLED_BY_PATIENT' ? 'CANCEL_CONFIRMED' : 'CANCEL_BY_DOCTOR',
          data: { appointmentId: appt.id }
        }
      });
      break;

    case 'IN_PROGRESS':
      // No acción — solo registro en audit log
      break;

    case 'COMPLETED_AUTO':
    case 'COMPLETED_MANUAL':
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: appt.patientEmail,
          template: 'CONSULTATION_COMPLETED',
          data: { appointmentId: appt.id }
        }
      });
      // Actualizar contador de consultas del especialista (para descuento 4.3%)
      actions.push({
        type: 'UPDATE_SPECIALIST_COUNTER',
        payload: { specialistId: appt.specialistId }
      });
      break;

    case 'NO_SHOW_PATIENT':
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: appt.patientEmail,
          template: 'NO_SHOW_PATIENT_NOTICE',
          data: { appointmentId: appt.id }
        }
      });
      actions.push({
        type: 'UPDATE_SPECIALIST_COUNTER',
        payload: { specialistId: appt.specialistId }
      });
      break;

    case 'NO_SHOW_DOCTOR':
      actions.push({
        type: 'ISSUE_REFUND',
        payload: {
          appointmentId: appt.id,
          amountMxn: appt.totalChargedMxn,
          reason: 'no_show_doctor'
        }
      });
      actions.push({
        type: 'SEND_EMAIL',
        payload: {
          to: appt.patientEmail,
          template: 'NO_SHOW_DOCTOR_REFUND',
          data: { appointmentId: appt.id }
        }
      });
      actions.push({
        type: 'NOTIFY_ADMIN',
        payload: { appointmentId: appt.id, reason: 'no_show_doctor' }
      });
      break;

    case 'REQUIRES_REVIEW':
      actions.push({
        type: 'FREEZE_PAYOUT',
        payload: { appointmentId: appt.id }
      });
      actions.push({
        type: 'OPEN_SUPPORT_TICKET',
        payload: { appointmentId: appt.id, reason: 'requires_review' }
      });
      actions.push({
        type: 'NOTIFY_ADMIN',
        payload: { appointmentId: appt.id, reason: 'requires_review' }
      });
      break;
  }

  return actions;
}

// ─── CÁLCULO DE COMISIÓN ─────────────────────────────────────

export function calculatePlatformFee(
  priceMxn: number,
  consultationsThisMonth: number
): {
  feePct:         number;
  feeMxn:         number;
  specialistGets: number;
} {
  const pct = consultationsThisMonth >= CONFIG.PLATFORM_FEE_VOLUME_MIN
    ? CONFIG.PLATFORM_FEE_VOLUME
    : CONFIG.PLATFORM_FEE_DEFAULT;

  const feeMxn = Math.max(
    Math.round(priceMxn * pct * 100) / 100,
    CONFIG.PLATFORM_FEE_MIN_MXN
  );

  return {
    feePct:         pct,
    feeMxn:         feeMxn,
    specialistGets: Math.round((priceMxn - feeMxn) * 100) / 100,
  };
}

// ─── VERIFICAR VENTANA DE CANCELACIÓN ────────────────────────

export function canPatientCancel(startTime: Date, now: Date = new Date()): boolean {
  const hoursUntilStart = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);
  return hoursUntilStart >= CONFIG.CANCEL_WINDOW_HOURS;
}

// ─── VERIFICAR VENTANA DE ACCESO A SALA ──────────────────────

export function canAccessRoom(startTime: Date, now: Date = new Date()): boolean {
  const minutesUntilStart = (startTime.getTime() - now.getTime()) / (1000 * 60);
  return minutesUntilStart <= CONFIG.ROOM_OPEN_BEFORE_MINUTES;
}

// ─── CLASE PRINCIPAL: AppointmentStateMachine ────────────────

export class AppointmentStateMachine {

  /**
   * Valida si una transición es permitida.
   * Esta es la única validación que importa.
   */
  static isValidTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
    const allowed = VALID_TRANSITIONS[from];
    if (!allowed) return false;
    return allowed.includes(to);
  }

  /**
   * Determina si un estado hace al appointment payout-eligible.
   */
  static getPayoutEligibility(status: AppointmentStatus): boolean | null {
    if (PAYOUT_ELIGIBLE_STATES.includes(status))   return true;
    if (PAYOUT_INELIGIBLE_STATES.includes(status)) return false;
    return null; // estado intermedio
  }

  /**
   * Ejecuta una transición de estado.
   * En producción, esto llama a la función `transition_appointment` de PostgreSQL
   * que garantiza atomicidad y registra en audit_log.
   *
   * @returns TransitionResult con las acciones que el backend debe ejecutar
   */
  static transition(
    appointment: AppointmentRecord,
    toStatus: AppointmentStatus,
    triggeredBy: TriggeredBy,
    metadata: Record<string, unknown> = {}
  ): TransitionResult {
    const from = appointment.status;

    if (!this.isValidTransition(from, toStatus)) {
      throw new Error(
        `Transición inválida: ${from} → ${toStatus} (appointment: ${appointment.id})`
      );
    }

    const updatedAppointment: AppointmentRecord = {
      ...appointment,
      status:        toStatus,
      payoutEligible: this.getPayoutEligibility(toStatus) ?? appointment.payoutEligible,
    };

    const actions = getPostTransitionActions(from, toStatus, updatedAppointment);

    return {
      success:        true,
      appointment:    updatedAppointment,
      previousStatus: from,
      newStatus:      toStatus,
      payoutEligible: this.getPayoutEligibility(toStatus),
      actions,
    };
  }

  // ── Métodos de conveniencia por evento ────────────────────

  /** Stripe webhook: pago con tarjeta confirmado */
  static onStripeCardPaid(appt: AppointmentRecord) {
    return this.transition(appt, 'PAID', 'webhook_stripe', { event: 'STRIPE_CARD_PAID' });
  }

  /** Stripe webhook: SPEI iniciado */
  static onStripeSpeiPending(appt: AppointmentRecord) {
    return this.transition(appt, 'PENDING_PAYMENT', 'webhook_stripe', { event: 'STRIPE_SPEI_PENDING' });
  }

  /** Stripe webhook: SPEI confirmado */
  static onStripeSpeiPaid(appt: AppointmentRecord) {
    return this.transition(appt, 'PAID', 'webhook_stripe', { event: 'STRIPE_SPEI_PAID' });
  }

  /** Daily webhook: primer participante entra a la sala */
  static onDailyParticipantJoined(appt: AppointmentRecord) {
    if (appt.status !== 'PAID') return null; // ya estaba IN_PROGRESS
    return this.transition(appt, 'IN_PROGRESS', 'webhook_daily', { event: 'DAILY_PARTICIPANT_JOINED' });
  }

  /** Cron job: TTL de HOLD expiró */
  static onHoldExpired(appt: AppointmentRecord) {
    return this.transition(appt, 'EXPIRED', 'system', { event: 'HOLD_EXPIRED' });
  }

  /** Cron job: TTL de SPEI expiró */
  static onSpeiExpired(appt: AppointmentRecord) {
    return this.transition(appt, 'EXPIRED', 'system', { event: 'PENDING_PAYMENT_EXPIRED' });
  }

  /** Paciente solicita cancelar */
  static onPatientCancelRequest(appt: AppointmentRecord): TransitionResult {
    if (!canPatientCancel(appt.startTime)) {
      throw new Error(
        `Cancelación denegada: faltan menos de ${CONFIG.CANCEL_WINDOW_HOURS} horas para la consulta.`
      );
    }
    return this.transition(appt, 'CANCELLED_BY_PATIENT', 'patient', {
      event: 'PATIENT_CANCEL_REQUESTED'
    });
  }

  /** Especialista cancela */
  static onDoctorCancelRequest(appt: AppointmentRecord) {
    return this.transition(appt, 'CANCELLED_BY_DOCTOR', 'doctor', {
      event: 'DOCTOR_CANCEL_REQUESTED'
    });
  }

  /** Stripe webhook: refund procesado */
  static onRefundSucceeded(appt: AppointmentRecord) {
    return this.transition(appt, 'REFUNDED', 'webhook_stripe', {
      event: 'STRIPE_REFUND_SUCCEEDED'
    });
  }

  /** Cron job: evaluación automática post-consulta */
  static onAutoEvaluation(
    appt: AppointmentRecord,
    doctorSeconds: number,
    patientSeconds: number
  ): TransitionResult {
    const minSecs = CONFIG.DAILY_MIN_MINUTES * 60;
    let toStatus: AppointmentStatus;
    let notes: string;

    if (doctorSeconds >= minSecs && patientSeconds >= minSecs) {
      toStatus = 'COMPLETED_AUTO';
      notes = `Ambos presentes. Doctor: ${doctorSeconds}s, Paciente: ${patientSeconds}s`;
    } else if (doctorSeconds < 60 && patientSeconds >= 60) {
      toStatus = 'NO_SHOW_DOCTOR';
      notes = `Especialista no se presentó. Doctor: ${doctorSeconds}s`;
    } else if (patientSeconds < 60 && doctorSeconds >= minSecs) {
      toStatus = 'NO_SHOW_PATIENT';
      notes = `Paciente no se presentó. Paciente: ${patientSeconds}s`;
    } else {
      toStatus = 'REQUIRES_REVIEW';
      notes = `Evidencia insuficiente. Doctor: ${doctorSeconds}s, Paciente: ${patientSeconds}s, Umbral: ${minSecs}s`;
    }

    return this.transition(appt, toStatus, 'system', {
      event: 'AUTO_EVALUATION_RUN',
      doctorSeconds,
      patientSeconds,
      minSeconds: minSecs,
      notes,
    });
  }

  /** Admin override */
  static adminOverride(
    appt: AppointmentRecord,
    toStatus: 'COMPLETED_MANUAL' | 'NO_SHOW_PATIENT' | 'NO_SHOW_DOCTOR',
    adminId: string,
    notes: string
  ) {
    return this.transition(appt, toStatus, 'admin', {
      event: 'ADMIN_OVERRIDE_COMPLETED',
      adminId,
      notes,
    });
  }
}

// ─── EJEMPLO DE USO ──────────────────────────────────────────
/*
import { AppointmentStateMachine, calculatePlatformFee } from './stateMachine';

// 1. Calcular comisión al crear la cita
const fee = calculatePlatformFee(800, 5); // $800 MXN, 5 consultas este mes
// → { feePct: 0.05, feeMxn: 40 → aplicar mínimo → 45, specialistGets: 755 }

// 2. Stripe webhook llega → tarjeta pagada
const result = AppointmentStateMachine.onStripeCardPaid(appointment);
// result.actions → [CREATE_DAILY_ROOM, SEND_EMAIL(confirmación), ...]

// 3. Ejecutar acciones
for (const action of result.actions) {
  await actionHandler.execute(action);
}

// 4. Cron post-consulta → evaluación
const evalResult = AppointmentStateMachine.onAutoEvaluation(
  appointment,
  doctorSeconds,  // de daily_sessions
  patientSeconds
);
// Si doctorSeconds < 60 → evalResult.newStatus = 'NO_SHOW_DOCTOR' → refund automático
*/

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/db/supabase";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

const CANCELLATION_WINDOW_HOURS = 6;

/**
 * POST /api/appointments/[id]/cancel
 * Body: { patientEmail: string }
 *
 * Rules:
 *  - Only the patient (matched by email) can cancel
 *  - If more than 6 hours before appointment → full refund
 *  - If less than 6 hours → no refund (policy)
 *  - Specialists can force refund from their dashboard (separate endpoint)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: appointmentId } = params;

  let patientEmail: string;
  try {
    ({ patientEmail } = await req.json());
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  if (!patientEmail) {
    return NextResponse.json({ error: "Se requiere el email del paciente." }, { status: 400 });
  }

  const db = supabaseAdmin();

  // ── Load appointment ───────────────────────────────────────────────────────
  const { data: appt, error } = await db
    .from("appointments")
    .select("id, status, scheduled_at, patient_email, stripe_payment_intent_id, refunded, price, currency")
    .eq("id", appointmentId)
    .eq("patient_email", patientEmail)
    .single();

  if (error || !appt) {
    return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
  }

  if (["canceled", "completed", "disputed"].includes(appt.status)) {
    return NextResponse.json(
      { error: "Esta cita no puede cancelarse." },
      { status: 422 }
    );
  }

  // ── Determine refund eligibility ──────────────────────────────────────────
  const now = new Date();
  const scheduledAt = new Date(appt.scheduled_at);
  const hoursUntilAppointment = (scheduledAt.getTime() - now.getTime()) / (1000 * 60 * 60);
  const isEligibleForRefund = hoursUntilAppointment > CANCELLATION_WINDOW_HOURS;

  let refunded = false;

  // ── Process refund if eligible ────────────────────────────────────────────
  if (isEligibleForRefund && appt.stripe_payment_intent_id && !appt.refunded) {
    try {
      await stripe.refunds.create({
        payment_intent: appt.stripe_payment_intent_id,
        // Full refund — no fee retained
        refund_application_fee: true,
        reverse_transfer: true,
      });
      refunded = true;
    } catch (refundErr) {
      console.error("[cancel] Stripe refund error:", refundErr);
      return NextResponse.json(
        { error: "Error al procesar el reembolso. Contacta a soporte." },
        { status: 500 }
      );
    }
  }

  // ── Update appointment ────────────────────────────────────────────────────
  await db
    .from("appointments")
    .update({
      status: "canceled",
      canceled_at: new Date().toISOString(),
      refunded,
    })
    .eq("id", appointmentId);

  return NextResponse.json({
    canceled: true,
    refunded,
    message: refunded
      ? "Cita cancelada. El reembolso se reflejará en 5-10 días hábiles."
      : `Cita cancelada. No aplica reembolso (cancelación con menos de ${CANCELLATION_WINDOW_HOURS} horas de anticipación).`,
  });
}

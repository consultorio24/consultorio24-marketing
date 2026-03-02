import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/db/supabase";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

/**
 * POST /api/checkout
 * Body: { specialistId, patientName, patientEmail, scheduledAt, price, currency }
 *
 * Flow:
 *  1. Validate & load specialist from Supabase (verify has stripe_account_id)
 *  2. Create appointment row in Supabase with status "pending_payment"
 *  3. Create Stripe Checkout Session with application_fee_amount
 *  4. Return { checkoutUrl }
 */

const COMMISSION_DEFAULT = 0.05; // 5%
const COMMISSION_HIGH_VOLUME = 0.043; // 4.3% for 20+ consultations/month

async function getCommissionRate(specialistId: string): Promise<number> {
  const db = supabaseAdmin();

  // Count confirmed appointments this calendar month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { count } = await db
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .eq("specialist_id", specialistId)
    .in("status", ["confirmed", "completed"])
    .gte("created_at", startOfMonth.toISOString());

  return (count ?? 0) >= 20 ? COMMISSION_HIGH_VOLUME : COMMISSION_DEFAULT;
}

export async function POST(req: NextRequest) {
  try {
    const { specialistId, patientName, patientEmail, scheduledAt, price, currency } =
      await req.json();

    if (!specialistId || !patientName || !patientEmail || !scheduledAt || !price || !currency) {
      return NextResponse.json({ error: "Faltan datos requeridos." }, { status: 400 });
    }

    const db = supabaseAdmin();

    // ── 1. Load specialist ────────────────────────────────────────────────────
    const { data: specialist, error: specError } = await db
      .from("specialists")
      .select("id, full_name, stripe_account_id, is_approved, is_public, cal_username")
      .eq("id", specialistId)
      .eq("is_approved", true)
      .eq("is_public", true)
      .single();

    if (specError || !specialist) {
      return NextResponse.json({ error: "Especialista no disponible." }, { status: 404 });
    }

    if (!specialist.stripe_account_id) {
      return NextResponse.json(
        { error: "El especialista aún no ha configurado su cuenta de pagos." },
        { status: 422 }
      );
    }

    // ── 2. Create appointment (pending_payment) ────────────────────────────────
    const { data: appointment, error: apptError } = await db
      .from("appointments")
      .insert({
        specialist_id: specialistId,
        patient_email: patientEmail,
        patient_name: patientName,
        scheduled_at: scheduledAt,
        duration_minutes: 50,
        price,
        currency: currency.toUpperCase(),
        status: "pending_payment",
      })
      .select("id")
      .single();

    if (apptError || !appointment) {
      console.error("[checkout] Insert appointment error:", apptError);
      return NextResponse.json({ error: "No se pudo crear la cita." }, { status: 500 });
    }

    // ── 3. Compute application fee ────────────────────────────────────────────
    const commissionRate = await getCommissionRate(specialistId);
    // Stripe amounts are in smallest currency unit; MXN uses centavos
    const amountCentavos = Math.round(price * 100);
    const applicationFee = Math.round(amountCentavos * commissionRate);

    // ── 4. Create Stripe Checkout Session ────────────────────────────────────
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: patientEmail,
        line_items: [
          {
            price_data: {
              currency: currency.toLowerCase(),
              unit_amount: amountCentavos,
              product_data: {
                name: `Consulta con ${specialist.full_name}`,
                description: `50 minutos · ${new Date(scheduledAt).toLocaleDateString("es-MX", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`,
              },
            },
            quantity: 1,
          },
        ],
        payment_intent_data: {
          application_fee_amount: applicationFee,
          // Transfer to the specialist's connected account
          transfer_data: {
            destination: specialist.stripe_account_id,
          },
        },
        // Store appointment id to retrieve it in the webhook
        metadata: {
          appointment_id: appointment.id,
          specialist_id: specialistId,
          patient_email: patientEmail,
          patient_name: patientName,
          scheduled_at: scheduledAt,
          commission_rate: String(commissionRate),
        },
        success_url: `${APP_URL}/mis-citas?success=1&email=${encodeURIComponent(patientEmail)}`,
        cancel_url: `${APP_URL}/${specialist.cal_username ?? specialistId}?canceled=1`,
      },
      {
        // Needed for application_fee_amount
        stripeAccount: undefined, // charge is on platform account
      }
    );

    // Save checkout session id for tracking
    await db
      .from("appointments")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", appointment.id);

    return NextResponse.json({ checkoutUrl: session.url });
  } catch (err) {
    console.error("[checkout] Unexpected error:", err);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

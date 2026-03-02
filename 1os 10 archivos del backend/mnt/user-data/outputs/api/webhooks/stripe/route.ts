import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/db/supabase";
import { advanceAppointmentState } from "@/lib/state-machine";
import { sendConfirmationEmails } from "@/lib/email";
import { createDailyRoom } from "@/lib/daily";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * Stripe sends the raw body, so we MUST NOT use NextRequest.json().
 * We read the raw text and verify the signature.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, WEBHOOK_SECRET);
  } catch (err) {
    console.error("[stripe webhook] Invalid signature:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const db = supabaseAdmin();

  try {
    switch (event.type) {

      // ──────────────────────────────────────────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.payment_status !== "paid") break;

        const appointmentId = session.metadata?.appointment_id;
        if (!appointmentId) {
          console.error("[stripe webhook] No appointment_id in metadata");
          break;
        }

        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;

        // ── Create Daily.co room ──────────────────────────────────────────
        const scheduledAt = session.metadata?.scheduled_at ?? new Date().toISOString();
        const dailyRoomUrl = await createDailyRoom({
          appointmentId,
          scheduledAt,
        });

        // ── Update appointment → confirmed ────────────────────────────────
        await db
          .from("appointments")
          .update({
            status: "confirmed",
            stripe_payment_intent_id: paymentIntentId ?? null,
            daily_room_url: dailyRoomUrl,
          })
          .eq("id", appointmentId);

        // ── Advance state machine ─────────────────────────────────────────
        await advanceAppointmentState(appointmentId, "payment_confirmed");

        // ── Load appointment + specialist for email ───────────────────────
        const { data: appt } = await db
          .from("appointments")
          .select(
            "id, patient_name, patient_email, scheduled_at, duration_minutes, price, currency, daily_room_url, specialist:specialist_id(full_name, email)"
          )
          .eq("id", appointmentId)
          .single();

        if (appt) {
          await sendConfirmationEmails({
            appointmentId,
            patientName: appt.patient_name,
            patientEmail: appt.patient_email,
            specialistName: (appt.specialist as { full_name: string })?.full_name ?? "",
            specialistEmail: (appt.specialist as { email: string })?.email ?? "",
            scheduledAt: appt.scheduled_at,
            durationMinutes: appt.duration_minutes,
            dailyRoomUrl: appt.daily_room_url ?? "",
            price: appt.price,
            currency: appt.currency,
          });
        }

        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const appointmentId = pi.metadata?.appointment_id;
        if (!appointmentId) break;

        await db
          .from("appointments")
          .update({ status: "canceled" })
          .eq("id", appointmentId)
          .eq("status", "pending_payment"); // only if still pending

        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const paymentIntentId =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id;

        if (!paymentIntentId) break;

        await db
          .from("appointments")
          .update({ status: "disputed" })
          .eq("stripe_payment_intent_id", paymentIntentId);

        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      case "account.updated": {
        const account = event.data.object as Stripe.Account;

        if (account.charges_enabled && account.details_submitted) {
          // Mark specialist account as fully onboarded
          await db
            .from("specialists")
            .update({ stripe_account_id: account.id })
            .eq("stripe_account_id", account.id);
        }

        break;
      }

      default:
        // Unhandled event type — that's OK
        break;
    }
  } catch (err) {
    console.error(`[stripe webhook] Error handling ${event.type}:`, err);
    // Return 200 to prevent Stripe from retrying events we've partially processed
    return NextResponse.json({ received: true, error: "Internal processing error." });
  }

  return NextResponse.json({ received: true });
}

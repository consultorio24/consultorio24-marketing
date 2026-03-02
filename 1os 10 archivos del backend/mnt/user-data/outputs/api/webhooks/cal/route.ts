import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/lib/db/supabase";
import { advanceAppointmentState } from "@/lib/state-machine";

const CAL_WEBHOOK_SECRET = process.env.CAL_WEBHOOK_SECRET!;

function verifyCalSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const hmac = createHmac("sha256", CAL_WEBHOOK_SECRET);
  hmac.update(rawBody);
  const expected = hmac.digest("hex");
  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-cal-signature-256");

  // Cal.com signs with HMAC-SHA256 — verify to prevent spoofing
  if (!verifyCalSignature(rawBody, signature)) {
    console.error("[cal webhook] Invalid signature");
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const triggerEvent = payload.triggerEvent as string;
  const bookingData = payload.payload as Record<string, unknown> | undefined;

  if (!bookingData) {
    return NextResponse.json({ received: true });
  }

  const db = supabaseAdmin();

  try {
    switch (triggerEvent) {

      case "BOOKING_CREATED": {
        /**
         * At this point Stripe has already confirmed payment and the appointment
         * row exists. We just need to store the Cal.com booking id so we can
         * reference it later for reschedules / cancellations.
         */
        const calBookingId = String(bookingData.uid ?? bookingData.id ?? "");
        const startTime = bookingData.startTime as string | undefined;
        const attendees = bookingData.attendees as { email?: string }[] | undefined;
        const patientEmail = attendees?.find((a) => a.email)?.email;

        if (calBookingId && patientEmail) {
          // Find the appointment that matches this patient + time
          const { data: appt } = await db
            .from("appointments")
            .select("id")
            .eq("patient_email", patientEmail)
            .eq("scheduled_at", startTime ?? "")
            .eq("status", "confirmed")
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          if (appt) {
            await db
              .from("appointments")
              .update({ cal_booking_id: calBookingId })
              .eq("id", appt.id);
          }
        }
        break;
      }

      case "BOOKING_CANCELLED": {
        const calBookingId = String(bookingData.uid ?? bookingData.id ?? "");
        if (!calBookingId) break;

        const { data: appt } = await db
          .from("appointments")
          .select("id, status, scheduled_at, patient_email")
          .eq("cal_booking_id", calBookingId)
          .single();

        if (!appt) break;

        // Only cancel if not already canceled/completed
        if (!["canceled", "completed", "disputed"].includes(appt.status)) {
          await db
            .from("appointments")
            .update({ status: "canceled", canceled_at: new Date().toISOString() })
            .eq("id", appt.id);

          await advanceAppointmentState(appt.id, "cal_canceled");
        }
        break;
      }

      case "BOOKING_RESCHEDULED": {
        const calBookingId = String(bookingData.uid ?? bookingData.id ?? "");
        const newStartTime = bookingData.startTime as string | undefined;
        if (!calBookingId || !newStartTime) break;

        await db
          .from("appointments")
          .update({ scheduled_at: newStartTime })
          .eq("cal_booking_id", calBookingId)
          .not("status", "in", '("canceled","completed","disputed")');

        break;
      }

      default:
        // Other events (e.g. BOOKING_PAYMENT_INITIATED) — ignore
        break;
    }
  } catch (err) {
    console.error(`[cal webhook] Error handling ${triggerEvent}:`, err);
  }

  return NextResponse.json({ received: true });
}

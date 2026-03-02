import { NextRequest, NextResponse } from "next/server";
import { markCompletedAppointments } from "@/lib/state-machine";
import { supabaseAdmin } from "@/lib/db/supabase";
import { sendEmail } from "@/lib/email-internal";

/**
 * GET /api/cron
 *
 * Scheduled jobs. Called by Vercel Cron (configure in vercel.json).
 * Protected by CRON_SECRET env var.
 *
 * Jobs:
 *   1. Mark confirmed appointments as "completed" if scheduled_at + 90min has passed
 *   2. Send 24-hour reminder emails to patients and specialists
 */

const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(req: NextRequest) {
  // Verify secret to prevent unauthorized calls
  const authHeader = req.headers.get("authorization");
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const results: Record<string, unknown> = {};

  // ── Job 1: Mark completed ─────────────────────────────────────────────────
  try {
    const completed = await markCompletedAppointments();
    results.completed = completed;
  } catch (err) {
    console.error("[cron] markCompleted error:", err);
    results.completedError = String(err);
  }

  // ── Job 2: Send 24h reminders ─────────────────────────────────────────────
  try {
    const reminded = await sendReminders();
    results.reminders = reminded;
  } catch (err) {
    console.error("[cron] reminders error:", err);
    results.remindersError = String(err);
  }

  return NextResponse.json({ ok: true, ...results });
}

async function sendReminders(): Promise<number> {
  const db = supabaseAdmin();

  // Find appointments in the next 24–25 hour window (1h buffer to avoid double-sending)
  const windowStart = new Date(Date.now() + 23 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();

  const { data: appointments } = await db
    .from("appointments")
    .select(
      `id, patient_name, patient_email, scheduled_at, daily_room_url,
       specialist:specialist_id (full_name, email)`
    )
    .eq("status", "confirmed")
    .gte("scheduled_at", windowStart)
    .lte("scheduled_at", windowEnd);

  if (!appointments?.length) return 0;

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;
  let count = 0;

  for (const appt of appointments) {
    const specialist = appt.specialist as { full_name: string; email: string } | null;
    const dateStr = new Date(appt.scheduled_at).toLocaleString("es-MX", {
      weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit",
      timeZone: "America/Mexico_City",
    });

    const reminderHtml = (name: string, roomUrl: string | null) => `
      <div style="background:#0B1740;color:#F0EDE6;font-family:Helvetica Neue,sans-serif;padding:40px 20px;max-width:560px;margin:0 auto;">
        <h2 style="font-family:Georgia,serif;font-weight:400;color:#C9A84C;margin-bottom:8px;">Recordatorio de consulta</h2>
        <p style="color:#8898C4;">Hola ${name}, tu consulta es mañana.</p>
        <p style="margin:16px 0;"><strong>${dateStr} (CDMX)</strong></p>
        ${roomUrl ? `<a href="${roomUrl}" style="display:inline-block;background:#5B5EF4;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;">Entrar a videollamada →</a>` : ""}
        <p style="margin-top:24px;color:#8898C4;font-size:0.8rem;">
          ¿Necesitas cancelar? <a href="${APP_URL}/mis-citas" style="color:#C9A84C;">Hazlo aquí</a> con más de 6 horas de anticipación para recibir reembolso.
        </p>
      </div>`;

    // Send to patient
    await sendEmail(
      appt.patient_email,
      `Recordatorio: tu consulta es mañana · ${dateStr}`,
      reminderHtml(appt.patient_name, appt.daily_room_url)
    );

    // Send to specialist
    if (specialist?.email) {
      await sendEmail(
        specialist.email,
        `Cita mañana: ${appt.patient_name} · ${dateStr}`,
        reminderHtml(specialist.full_name, appt.daily_room_url)
      );
    }

    count++;
  }

  return count;
}

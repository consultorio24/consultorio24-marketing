/**
 * lib/email.ts
 *
 * Sends confirmation emails to patient and specialist after a booking is confirmed.
 *
 * Uses Resend (https://resend.com) — add RESEND_API_KEY to your .env.local.
 * Alternatively you can swap the send() function for any transactional email
 * provider (Postmark, SendGrid, Mailgun, etc.).
 *
 * Required env var:
 *   RESEND_API_KEY=re_...
 *   EMAIL_FROM=Consultorio24 <hola@consultorio24.com>
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM ?? "Consultorio24 <hola@consultorio24.com>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

export interface ConfirmationEmailData {
  appointmentId: string;
  patientName: string;
  patientEmail: string;
  specialistName: string;
  specialistEmail: string;
  scheduledAt: string; // ISO
  durationMinutes: number;
  dailyRoomUrl: string;
  price: number;
  currency: string;
}

// ── Formatters ────────────────────────────────────────────────────────────────

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Mexico_City",
  });
}

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(price);
}

// ── HTML Templates ────────────────────────────────────────────────────────────

function patientEmailHtml(data: ConfirmationEmailData): string {
  const { patientName, specialistName, scheduledAt, durationMinutes, dailyRoomUrl, price, currency, appointmentId } = data;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Confirmación de consulta</title>
</head>
<body style="background:#0B1740;color:#F0EDE6;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;margin:0;padding:0;">
  <div style="max-width:560px;margin:40px auto;padding:0 20px;">
    <div style="text-align:center;margin-bottom:32px;">
      <h1 style="font-family:Georgia,serif;font-weight:400;font-size:1.8rem;color:#C9A84C;margin:0;">Consultorio<span style="color:#F0EDE6;">24</span></h1>
    </div>
    <div style="background:#1A2A6B;border-radius:12px;padding:32px;border:1px solid rgba(201,168,76,0.15);">
      <h2 style="font-family:Georgia,serif;font-weight:400;font-size:1.3rem;margin:0 0 8px;">¡Consulta confirmada!</h2>
      <p style="color:#8898C4;font-size:0.9rem;margin:0 0 24px;">Hola ${patientName}, tu consulta ha sido reservada y pagada.</p>

      <table style="width:100%;border-collapse:collapse;font-size:0.88rem;">
        <tr>
          <td style="padding:8px 0;color:#8898C4;width:40%;">Especialista</td>
          <td style="padding:8px 0;font-weight:600;">${specialistName}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Fecha y hora</td>
          <td style="padding:8px 0;font-weight:600;">${formatDateTime(scheduledAt)} (CDMX)</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Duración</td>
          <td style="padding:8px 0;">${durationMinutes} minutos</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Total pagado</td>
          <td style="padding:8px 0;">${formatPrice(price, currency)}</td>
        </tr>
      </table>

      <div style="margin:28px 0;text-align:center;">
        <a href="${dailyRoomUrl}" style="display:inline-block;background:#5B5EF4;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:0.95rem;">
          Entrar a la videollamada
        </a>
        <p style="color:#8898C4;font-size:0.75rem;margin-top:10px;">Este link es exclusivo para tu consulta. No lo compartas.</p>
      </div>

      <div style="border-top:1px solid rgba(200,168,76,0.1);padding-top:20px;font-size:0.8rem;color:#8898C4;">
        <p style="margin:0 0 6px;"><strong style="color:#F0EDE6;">Política de cancelación:</strong> Cancela con más de 6 horas de anticipación para obtener un reembolso completo.</p>
        <p style="margin:0;"><a href="${APP_URL}/mis-citas?email=${encodeURIComponent(data.patientEmail)}" style="color:#C9A84C;text-decoration:none;">Ver mis citas →</a></p>
      </div>
    </div>

    <p style="text-align:center;color:#8898C4;font-size:0.75rem;margin-top:24px;">
      Consultorio24 · Consultas médicas en línea · México
    </p>
  </div>
</body>
</html>`;
}

function specialistEmailHtml(data: ConfirmationEmailData): string {
  const { patientName, scheduledAt, durationMinutes, dailyRoomUrl, price, currency } = data;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Nueva cita agendada</title>
</head>
<body style="background:#0B1740;color:#F0EDE6;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;margin:0;padding:0;">
  <div style="max-width:560px;margin:40px auto;padding:0 20px;">
    <div style="text-align:center;margin-bottom:32px;">
      <h1 style="font-family:Georgia,serif;font-weight:400;font-size:1.8rem;color:#C9A84C;margin:0;">Consultorio<span style="color:#F0EDE6;">24</span></h1>
    </div>
    <div style="background:#1A2A6B;border-radius:12px;padding:32px;border:1px solid rgba(201,168,76,0.15);">
      <h2 style="font-family:Georgia,serif;font-weight:400;font-size:1.3rem;margin:0 0 8px;">Nueva consulta agendada</h2>
      <p style="color:#8898C4;font-size:0.9rem;margin:0 0 24px;">Tienes una nueva cita confirmada y pagada.</p>

      <table style="width:100%;border-collapse:collapse;font-size:0.88rem;">
        <tr>
          <td style="padding:8px 0;color:#8898C4;width:40%;">Paciente</td>
          <td style="padding:8px 0;font-weight:600;">${patientName}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Fecha y hora</td>
          <td style="padding:8px 0;font-weight:600;">${formatDateTime(scheduledAt)} (CDMX)</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Duración</td>
          <td style="padding:8px 0;">${durationMinutes} minutos</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#8898C4;">Cobrado al paciente</td>
          <td style="padding:8px 0;">${formatPrice(price, currency)}</td>
        </tr>
      </table>

      <div style="margin:28px 0;text-align:center;">
        <a href="${dailyRoomUrl}" style="display:inline-block;background:#5B5EF4;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:0.95rem;">
          Entrar a la videollamada
        </a>
        <p style="color:#8898C4;font-size:0.75rem;margin-top:10px;">El mismo link sirve para entrar cuando sea el momento de la cita.</p>
      </div>

      <div style="border-top:1px solid rgba(200,168,76,0.1);padding-top:20px;font-size:0.8rem;color:#8898C4;">
        <p style="margin:0;"><a href="${APP_URL}/dashboard" style="color:#C9A84C;text-decoration:none;">Ver mi dashboard →</a></p>
      </div>
    </div>
    <p style="text-align:center;color:#8898C4;font-size:0.75rem;margin-top:24px;">Consultorio24 · México</p>
  </div>
</body>
</html>`;
}

// ── Send via Resend ───────────────────────────────────────────────────────────

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!RESEND_API_KEY) {
    // Fail-safe: log to console in development when key isn't configured
    console.warn(`[email] RESEND_API_KEY not set. Would send to ${to}: ${subject}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM, to, subject, html }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error(`[email] Resend error sending to ${to}:`, body);
    // Don't throw — email failure shouldn't break the booking flow
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function sendConfirmationEmails(data: ConfirmationEmailData): Promise<void> {
  const dateStr = formatDateTime(data.scheduledAt);

  await Promise.allSettled([
    sendEmail(
      data.patientEmail,
      `Confirmación de consulta con ${data.specialistName} · ${dateStr}`,
      patientEmailHtml(data)
    ),
    sendEmail(
      data.specialistEmail,
      `Nueva cita: ${data.patientName} · ${dateStr}`,
      specialistEmailHtml(data)
    ),
  ]);
}

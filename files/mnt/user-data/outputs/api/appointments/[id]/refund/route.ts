import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/db/supabase";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { id: appointmentId } = params;
  const { specialistEmail } = await req.json().catch(() => ({}));
  if (!specialistEmail) return NextResponse.json({ error: "Se requiere specialistEmail." }, { status: 400 });

  const db = supabaseAdmin();
  const { data: specialist } = await db.from("specialists").select("id").eq("email", specialistEmail.toLowerCase()).single();
  if (!specialist) return NextResponse.json({ error: "Especialista no encontrado." }, { status: 404 });

  const { data: appt } = await db.from("appointments").select("id, status, stripe_payment_intent_id, refunded, specialist_id").eq("id", appointmentId).eq("specialist_id", specialist.id).single();
  if (!appt) return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
  if (appt.refunded) return NextResponse.json({ error: "Ya fue reembolsada." }, { status: 422 });
  if (!appt.stripe_payment_intent_id) return NextResponse.json({ error: "Sin pago registrado." }, { status: 422 });

  try {
    await stripe.refunds.create({ payment_intent: appt.stripe_payment_intent_id, refund_application_fee: true, reverse_transfer: true });
  } catch (err) {
    console.error("[refund]", err);
    return NextResponse.json({ error: "Error en Stripe al reembolsar." }, { status: 500 });
  }

  await db.from("appointments").update({ refunded: true, status: "canceled", canceled_at: new Date().toISOString() }).eq("id", appointmentId);
  return NextResponse.json({ refunded: true });
}

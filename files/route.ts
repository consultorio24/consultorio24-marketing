import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email")?.toLowerCase();
  if (!email) return NextResponse.json({ error: "Se requiere email." }, { status: 400 });

  const db = supabaseAdmin();

  const { data: specialist, error } = await db
    .from("specialists")
    .select("id, username, full_name, email, specialty, currency, stripe_account_id, is_approved, is_public")
    .eq("email", email)
    .single();

  if (error || !specialist) return NextResponse.json({ error: "Especialista no encontrado." }, { status: 404 });

  const { data: appointments } = await db
    .from("appointments")
    .select("id, patient_name, patient_email, scheduled_at, duration_minutes, price, currency, status, daily_room_url, refunded, canceled_at, created_at")
    .eq("specialist_id", specialist.id)
    .order("scheduled_at", { ascending: false })
    .limit(200);

  const appts = appointments ?? [];
  const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);

  const billable = appts.filter(a => ["confirmed","completed"].includes(a.status));
  const thisMonth = billable.filter(a => new Date(a.created_at ?? a.scheduled_at) >= startOfMonth);

  const stats = {
    thisMonthCount: thisMonth.length,
    thisMonthRevenue: thisMonth.reduce((s,a) => s + Number(a.price), 0),
    totalRevenue: billable.reduce((s,a) => s + Number(a.price), 0),
    completedTotal: appts.filter(a => a.status === "completed").length,
    commissionRate: thisMonth.length >= 20 ? 0.043 : 0.05,
    nextThreshold: Math.max(0, 20 - thisMonth.length),
  };

  return NextResponse.json({ specialist, appointments: appts, stats });
}

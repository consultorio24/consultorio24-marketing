import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

/**
 * GET /api/appointments?email=xxx@yyy.com
 *
 * Returns all appointments for a given patient email, ordered by scheduled_at desc.
 * Includes specialist info via join.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json({ error: "Se requiere el email." }, { status: 400 });
  }

  const db = supabaseAdmin();

  const { data, error } = await db
    .from("appointments")
    .select(
      `id, patient_name, patient_email, scheduled_at, duration_minutes,
       price, currency, status, daily_room_url, canceled_at, refunded,
       specialist:specialist_id (
         full_name, specialty, photo_url, username
       )`
    )
    .eq("patient_email", email.toLowerCase())
    .order("scheduled_at", { ascending: false });

  if (error) {
    console.error("[appointments GET] Supabase error:", error);
    return NextResponse.json({ error: "Error al cargar citas." }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

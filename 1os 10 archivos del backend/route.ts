import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: { username: string } }
) {
  const { username } = params;

  const db = supabaseAdmin();
  const { data, error } = await db
    .from("specialists")
    .select(
      "id, username, full_name, email, specialty, bio, photo_url, price_per_session, currency, languages, years_experience, cal_username, stripe_account_id, is_public, is_approved"
    )
    .eq("username", username)
    .eq("is_public", true)
    .eq("is_approved", true)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Especialista no encontrado." }, { status: 404 });
  }

  return NextResponse.json(data);
}

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

/**
 * GET /api/specialists?search=xxx&specialty=yyy&language=zzz&maxPrice=1000
 *
 * Returns all public + approved specialists with optional filters.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() ?? "";
  const specialty = searchParams.get("specialty")?.trim() ?? "";
  const language = searchParams.get("language")?.trim() ?? "";
  const maxPrice = searchParams.get("maxPrice")?.trim() ?? "";

  const db = supabaseAdmin();

  let query = db
    .from("specialists")
    .select(
      "id, username, full_name, specialty, bio, photo_url, price_per_session, currency, languages, years_experience"
    )
    .eq("is_public", true)
    .eq("is_approved", true)
    .order("full_name");

  // Full-text search on name + specialty
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,specialty.ilike.%${search}%,bio.ilike.%${search}%`
    );
  }

  if (specialty) {
    query = query.ilike("specialty", `%${specialty}%`);
  }

  if (language) {
    // languages is a text[] column — use the contains operator
    query = query.contains("languages", [language]);
  }

  if (maxPrice) {
    const max = parseFloat(maxPrice);
    if (!isNaN(max)) {
      query = query.lte("price_per_session", max);
    }
  }

  const { data, error } = await query;

  if (error) {
    console.error("[specialists GET] Supabase error:", error);
    return NextResponse.json({ error: "Error al cargar especialistas." }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

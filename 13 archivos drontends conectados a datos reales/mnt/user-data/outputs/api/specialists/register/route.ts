import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

/**
 * POST /api/specialists/register
 *
 * Creates (or updates) a specialist record in Supabase during onboarding.
 * Returns { id: uuid } so the frontend can proceed to Stripe Connect step.
 *
 * The specialist is created with is_approved=false (pending admin review).
 * Admin approves from the Supabase dashboard or a future admin UI.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  const {
    full_name, email, specialty, years_experience, languages,
    bio, photo_url, cal_username,
    price_per_session, currency,
  } = body;

  // Basic validation
  if (!full_name || !email || !specialty || !bio || !cal_username || !price_per_session) {
    return NextResponse.json({ error: "Faltan campos requeridos." }, { status: 400 });
  }

  const db = supabaseAdmin();

  // Generate username from name (lowercase, no accents, hyphenated)
  function generateUsername(name: string): string {
    return (name as string)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 30);
  }

  let username = generateUsername(full_name as string);

  // Ensure username is unique — append random suffix if taken
  const { data: existing } = await db
    .from("specialists")
    .select("id")
    .eq("username", username)
    .single();

  if (existing) {
    username = `${username}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // Check if specialist already registered with this email
  const { data: existingByEmail } = await db
    .from("specialists")
    .select("id")
    .eq("email", (email as string).toLowerCase())
    .single();

  if (existingByEmail) {
    // Update existing record instead of creating a new one
    const { error } = await db
      .from("specialists")
      .update({
        full_name, specialty,
        years_experience: years_experience ?? 0,
        languages: (languages as string[]) ?? ["Español"],
        bio, photo_url: photo_url || null,
        cal_username: (cal_username as string).toLowerCase(),
        price_per_session,
        currency: (currency as string) ?? "MXN",
      })
      .eq("id", existingByEmail.id);

    if (error) {
      console.error("[register] Update error:", error);
      return NextResponse.json({ error: "Error al actualizar datos." }, { status: 500 });
    }

    return NextResponse.json({ id: existingByEmail.id });
  }

  // Insert new specialist
  const { data: newSpec, error } = await db
    .from("specialists")
    .insert({
      username,
      full_name,
      email: (email as string).toLowerCase(),
      specialty,
      years_experience: years_experience ?? 0,
      languages: (languages as string[]) ?? ["Español"],
      bio,
      photo_url: photo_url || null,
      cal_username: (cal_username as string).toLowerCase(),
      price_per_session,
      currency: (currency as string) ?? "MXN",
      is_public: false,    // Set to true after admin approval
      is_approved: false,  // Admin must approve before specialist appears in directory
    })
    .select("id")
    .single();

  if (error || !newSpec) {
    console.error("[register] Insert error:", error);
    return NextResponse.json({ error: "Error al registrar especialista." }, { status: 500 });
  }

  return NextResponse.json({ id: newSpec.id });
}

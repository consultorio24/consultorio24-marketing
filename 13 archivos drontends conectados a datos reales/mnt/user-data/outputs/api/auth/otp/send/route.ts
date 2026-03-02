import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

/**
 * POST /api/auth/otp/send
 * Body: { email: string }
 *
 * Sends a 6-digit OTP to the patient's email via Supabase Auth (passwordless).
 * Supabase calls this "Magic Link" / OTP — we use signInWithOtp.
 */
export async function POST(req: NextRequest) {
  let email: string;
  try {
    ({ email } = await req.json());
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Email inválido." }, { status: 400 });
  }

  const db = supabaseAdmin();

  // Using admin client to trigger OTP — this works for both new and existing users
  const { error } = await db.auth.admin.generateLink({
    type: "magiclink",
    email: email.toLowerCase(),
    options: {
      // Redirect back to the app (not used for OTP flow, but required by Supabase)
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/mis-citas`,
    },
  });

  // Note: We use signInWithOtp on the client-facing Supabase to send the email OTP
  // The admin method above generates a link; for OTP we call the public API below.
  // ↑ The admin call above is a fallback; the better approach is the public signInWithOtp.

  // Actually use the correct method via fetch to Supabase Auth REST
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const otpRes = await fetch(`${supabaseUrl}/auth/v1/otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
    },
    body: JSON.stringify({
      email: email.toLowerCase(),
      create_user: true, // Create user if they don't exist
    }),
  });

  if (!otpRes.ok) {
    const body = await otpRes.json().catch(() => ({}));
    console.error("[otp/send] Supabase error:", body);
    return NextResponse.json({ error: "No se pudo enviar el código." }, { status: 500 });
  }

  return NextResponse.json({ sent: true });
}

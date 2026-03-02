import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/auth/otp/verify
 * Body: { email: string, token: string }
 *
 * Verifies the OTP token against Supabase Auth.
 * Returns { verified: true } on success.
 *
 * Note: We keep this server-side so we can set an httpOnly session cookie
 * in the future if needed. For now it's a simple verification pass-through.
 */
export async function POST(req: NextRequest) {
  let email: string;
  let token: string;
  try {
    ({ email, token } = await req.json());
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  if (!email || !token) {
    return NextResponse.json({ error: "Faltan datos." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  // Verify OTP via Supabase Auth REST API
  const verifyRes = await fetch(`${supabaseUrl}/auth/v1/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
    },
    body: JSON.stringify({
      type: "email",
      email: email.toLowerCase(),
      token,
    }),
  });

  const verifyData = await verifyRes.json().catch(() => ({}));

  if (!verifyRes.ok || verifyData.error) {
    return NextResponse.json(
      { error: verifyData.error_description ?? verifyData.error ?? "Código incorrecto o expirado." },
      { status: 401 }
    );
  }

  // Could set session cookie here for future server-side auth
  return NextResponse.json({ verified: true, email: email.toLowerCase() });
}

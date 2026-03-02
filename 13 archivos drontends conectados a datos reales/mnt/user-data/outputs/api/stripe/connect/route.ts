import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

/**
 * POST /api/stripe/connect
 * Body: { specialistId: string }
 *
 * Generates a Stripe Connect OAuth URL for the specialist to link their bank account.
 * After completing the OAuth flow, Stripe redirects to /api/stripe/connect/callback
 * with the authorization code.
 */
export async function POST(req: NextRequest) {
  let specialistId: string;
  try {
    ({ specialistId } = await req.json());
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  if (!specialistId) {
    return NextResponse.json({ error: "Se requiere specialistId." }, { status: 400 });
  }

  try {
    // Create a Stripe Connect account link for the specialist
    // We use "account onboarding" which handles everything (KYC, bank account, etc.)
    const account = await stripe.accounts.create({
      type: "express",
      country: "MX",
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      business_type: "individual",
      metadata: {
        specialist_id: specialistId,
      },
    });

    // Generate the onboarding link
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${APP_URL}/onboarding?stripe_refresh=1&specialist_id=${specialistId}`,
      return_url: `${APP_URL}/dashboard?stripe_connected=1`,
      type: "account_onboarding",
    });

    // Save the Stripe account ID immediately so the webhook can find the specialist
    const { supabaseAdmin } = await import("@/lib/db/supabase");
    const db = supabaseAdmin();
    await db
      .from("specialists")
      .update({ stripe_account_id: account.id })
      .eq("id", specialistId);

    return NextResponse.json({ url: accountLink.url });
  } catch (err) {
    console.error("[stripe/connect] Error:", err);
    return NextResponse.json({ error: "Error al conectar con Stripe." }, { status: 500 });
  }
}

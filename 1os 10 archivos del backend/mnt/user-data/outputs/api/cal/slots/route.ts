import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/cal/slots?calUsername=xxx&dateFrom=2025-06-01&dateTo=2025-06-07
 *
 * Proxies Cal.com's /slots/available endpoint so the API key is never exposed
 * to the browser.
 *
 * Cal.com API reference:
 *   GET https://api.cal.com/v2/slots/available
 *   Query params: username, start, end, duration
 */

const CAL_API_KEY = process.env.CAL_API_KEY!;
const CAL_API_BASE = "https://api.cal.com/v2";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const calUsername = searchParams.get("calUsername");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  if (!calUsername || !dateFrom || !dateTo) {
    return NextResponse.json({ error: "Faltan parámetros." }, { status: 400 });
  }

  // Cal.com v2 expects ISO datetime strings
  const startIso = new Date(`${dateFrom}T00:00:00`).toISOString();
  const endIso = new Date(`${dateTo}T23:59:59`).toISOString();

  const url = new URL(`${CAL_API_BASE}/slots/available`);
  url.searchParams.set("username", calUsername);
  url.searchParams.set("start", startIso);
  url.searchParams.set("end", endIso);
  url.searchParams.set("duration", "50"); // 50-minute consultations

  try {
    const calRes = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${CAL_API_KEY}`,
        "Content-Type": "application/json",
      },
      // Cache for 2 minutes to reduce Cal.com API load
      next: { revalidate: 120 },
    });

    if (!calRes.ok) {
      const body = await calRes.text();
      console.error("[cal/slots] Cal.com error:", calRes.status, body);
      return NextResponse.json({ error: "Error al consultar Cal.com." }, { status: 502 });
    }

    const calData = await calRes.json();

    /*
     * Cal.com v2 response shape:
     * { status: "success", data: { slots: { "2025-06-01": [{ time: "...", ...}], ... } } }
     *
     * We flatten this into a simple array of ISO strings.
     */
    const slotsMap: Record<string, { time: string }[]> =
      calData?.data?.slots ?? {};

    const slots: string[] = Object.values(slotsMap)
      .flat()
      .map((s) => s.time)
      .filter(Boolean)
      .sort();

    return NextResponse.json({ slots });
  } catch (err) {
    console.error("[cal/slots] Unexpected error:", err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

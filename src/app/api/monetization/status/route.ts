import { NextRequest, NextResponse } from "next/server";

const ENTITLEMENT_ID = "premium";

export async function GET(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid")?.trim();
  if (!uid) {
    return NextResponse.json({ isPremium: false });
  }

  const rcApiKey =
    process.env.REVENUECAT_API_KEY ??
    process.env.NEXT_PUBLIC_REVENUECAT_WEB_KEY ??
    "";

  if (!rcApiKey) {
    return NextResponse.json({ isPremium: false, configured: false });
  }

  try {
    const res = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`,
      {
        headers: {
          Authorization: `Bearer ${rcApiKey}`,
          "Content-Type": "application/json",
        },
        next: { revalidate: 60 },
      }
    );

    if (!res.ok) {
      return NextResponse.json({ isPremium: false });
    }

    const data = (await res.json()) as {
      subscriber?: {
        entitlements?: Record<
          string,
          { expires_date?: string | null }
        >;
      };
    };

    const entitlement = data.subscriber?.entitlements?.[ENTITLEMENT_ID];
    if (!entitlement) {
      return NextResponse.json({ isPremium: false });
    }

    const expiresDate = entitlement.expires_date;
    const isPremium =
      expiresDate === null ||
      expiresDate === undefined ||
      new Date(expiresDate).getTime() > Date.now();

    return NextResponse.json({ isPremium });
  } catch {
    return NextResponse.json({ isPremium: false });
  }
}

// src/app/api/assistant/artworks/route.ts
// Facts the site assistant may tell about each sculpture, in one language.
// Everything here is already public on the sculpture pages.
import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { toAssistantArtwork } from "@/lib/assistant/artwork-facts";
import { getArtworks } from "@/lib/artworks";

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("locale");
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  try {
    const artworks = await getArtworks();

    return NextResponse.json(
      artworks.map((artwork) => toAssistantArtwork(artwork, locale)),
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("[assistant] artworks unavailable", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}

import { NextResponse } from "next/server";

import { getCommandeDefaults } from "@/lib/commande-defaults";

export const dynamic = "force-dynamic";

// Contact details of the signed-in customer (all empty otherwise), asked for by
// the order form of pages served from the cache.
export async function GET() {
  return NextResponse.json(await getCommandeDefaults(), {
    headers: { "Cache-Control": "no-store" },
  });
}

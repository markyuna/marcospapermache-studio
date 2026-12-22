import { NextResponse } from "next/server";
import { createFormToken } from "@/lib/anti-spam";

export const dynamic = "force-dynamic";

// Signed timestamp the order form sends back: proves the request comes from the
// form and tells how long it took to fill in.
export async function GET() {
  return NextResponse.json(
    { token: createFormToken() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

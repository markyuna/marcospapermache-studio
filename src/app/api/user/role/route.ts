import { NextResponse } from "next/server";

import { getAuthenticatedUser, isAdminEmail } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

// Tells the account menu whether to show the admin link. Display only: every
// admin page and route checks the access again on its own.
export async function GET() {
  const user = await getAuthenticatedUser();

  return NextResponse.json(
    { isAdmin: isAdminEmail(user?.email) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

import "server-only";
import { getAuthenticatedUser } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase";
import { getUserProfile } from "@/lib/user-profile";

export type CommandeDefaults = {
  defaultName: string;
  defaultEmail: string;
  defaultPhone: string;
  defaultLocation: string;
};

/** Pre-fills the order form for a signed-in customer (all empty otherwise). */
export async function getCommandeDefaults(): Promise<CommandeDefaults> {
  const user = await getAuthenticatedUser();

  if (!user) {
    return {
      defaultName: "",
      defaultEmail: "",
      defaultPhone: "",
      defaultLocation: "",
    };
  }

  const [previous, profile] = await Promise.all([
    supabaseAdmin
      .from("commandes")
      .select("name, email")
      .eq("supabase_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    getUserProfile(user.id).catch((error) => {
      console.error("Could not load the customer profile:", error);
      return null;
    }),
  ]);

  return {
    defaultName: previous.data?.name ?? profile?.fullName ?? "",
    defaultEmail: previous.data?.email ?? user.email ?? "",
    defaultPhone: profile?.phone ?? "",
    defaultLocation: [profile?.city, profile?.country].filter(Boolean).join(", "),
  };
}

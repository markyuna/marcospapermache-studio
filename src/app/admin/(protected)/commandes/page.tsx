// src/app/admin/(protected)/commandes/page.tsx

import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import { pool } from "@/lib/prisma";
import DashboardCommandes from "@/components/admin/DashboardCommandes";
import type { Commande } from "@/types/commande";

export const dynamic = "force-dynamic";

const getCachedCommandes = unstable_cache(
  async (): Promise<Commande[]> => {
    const result = await pool.query<{
      id: number;
      name: string;
      email: string;
      project_type: string | null;
      message: string | null;
      budget: string | null;
      dimensions: string | null;
      status: string | null;
      created_at: Date;
      image_url: string | null;
      file_url: string | null;
    }>(
      // Separate limits, so a flood of spam never pushes real orders out.
      `(SELECT id, name, email, project_type, message, budget, dimensions,
               status, created_at, image_url, file_url
        FROM commandes
        WHERE status::text IS DISTINCT FROM 'spam'
        ORDER BY created_at DESC
        LIMIT 100)
       UNION ALL
       (SELECT id, name, email, project_type, message, budget, dimensions,
               status, created_at, image_url, file_url
        FROM commandes
        WHERE status::text = 'spam'
        ORDER BY created_at DESC
        LIMIT 50)
       ORDER BY created_at DESC`
    );
    return result.rows.map((r) => ({
      ...r,
      created_at: r.created_at.toISOString(),
    })) as Commande[];
  },
  ["admin-commandes"],
  { revalidate: 60, tags: ["commandes"] }
);

async function CommandesData() {
  let rows: Commande[];
  try {
    rows = await getCachedCommandes();
  } catch (err) {
    console.error("[commandes] DB query error:", err);
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-700 shadow-sm">
        Erreur lors du chargement des commandes.
      </div>
    );
  }

  return <DashboardCommandes commandes={rows} />;
}

function CommandesSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-7 w-36 rounded-lg bg-neutral-200" />
      <div className="h-8 w-full rounded-full bg-neutral-100" />
      <div className="divide-y divide-neutral-200/70 rounded-2xl border border-black/5 bg-paper-surface">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-3 py-2">
            <div className="h-12 w-12 rounded-lg bg-neutral-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-40 rounded-full bg-neutral-200" />
              <div className="h-3 w-56 max-w-full rounded-full bg-neutral-100" />
            </div>
            <div className="h-7 w-28 rounded-lg bg-neutral-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminCommandesPage() {
  return (
    <main className="min-h-screen bg-[linear-gradient(to_bottom,var(--paper-base),var(--paper-surface),var(--paper-base))] px-3 py-4 md:px-6 md:py-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Suspense fallback={<CommandesSkeleton />}>
          <CommandesData />
        </Suspense>
      </div>
    </main>
  );
}

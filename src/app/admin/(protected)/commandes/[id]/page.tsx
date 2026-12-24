import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Mail } from "lucide-react";

import { supabaseAdmin } from "@/lib/supabase";
import type { Commande } from "@/types/commande";
import CommandeStatusSelect from "@/components/admin/CommandeStatusSelect";
import AdminCommandeImagePreview from "@/components/admin/AdminCommandeImagePreview";
import ExpandableMessage from "@/components/admin/ExpandableMessage";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

function formatDate(date: string) {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(date));
  } catch {
    return date;
  }
}

export const dynamic = "force-dynamic";

export default async function AdminCommandeDetailPage({ params }: PageProps) {
  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId)) {
    notFound();
  }

  const { data, error } = await supabaseAdmin
    .from("commandes")
    .select("*")
    .eq("id", numericId)
    .single();

  if (error || !data) {
    notFound();
  }

  const commande = data as Commande;

  const card =
    "rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4";
  const actionCls =
    "inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-paper-surface px-3 py-2 text-sm font-medium text-neutral-700 transition hover:border-orange-200 hover:bg-orange-50";

  const details: [string, string | null][] = [
    ["Nom", commande.name],
    ["Email", commande.email],
    ["Type de projet", commande.project_type],
    ["Dimensions", commande.dimensions],
    ["Budget", commande.budget],
    ["Créée le", formatDate(commande.created_at)],
  ];

  return (
    <main className="min-h-screen bg-paper-base px-3 py-4 md:px-6 md:py-6">
      <div className="mx-auto max-w-7xl space-y-3">
        <div className="flex items-center gap-2">
          <Link
            href="/admin/commandes"
            aria-label="Retour aux commandes"
            className="rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-neutral-900 md:text-xl">
            Commande #{commande.id}
          </h1>
          <div className="w-36 shrink-0">
            <CommandeStatusSelect
              compact
              commandeId={commande.id}
              initialStatus={commande.status}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`mailto:${commande.email}?subject=Suivi de votre commande #${commande.id}`}
            className={actionCls}
          >
            <Mail className="h-4 w-4" />
            Envoyer un email
          </a>
          {commande.file_url ? (
            <a href={commande.file_url} target="_blank" rel="noreferrer" className={actionCls}>
              <Download className="h-4 w-4" />
              Ouvrir le fichier
            </a>
          ) : null}
        </div>

        <div
          className={
            commande.image_url
              ? "grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
              : ""
          }
        >
          <section className="min-w-0 space-y-3">
            <dl className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${card}`}>
              {details.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[11px] uppercase tracking-wide text-neutral-400">{label}</dt>
                  <dd className="break-words text-sm font-medium text-neutral-900">{value || "—"}</dd>
                </div>
              ))}
            </dl>

            <div className={card}>
              <h2 className="mb-2 text-sm font-semibold text-neutral-900">Message du client</h2>
              <ExpandableMessage
                text={commande.message || ""}
                emptyText="Aucun message fourni."
                previewLines={8}
              />
            </div>
          </section>

          {commande.image_url ? (
            <AdminCommandeImagePreview
              imageUrl={commande.image_url}
              alt={`Commande ${commande.id}`}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}

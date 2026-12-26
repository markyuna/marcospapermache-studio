"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import {
  ChevronDown,
  Download,
  ExternalLink,
  Eye,
  ImageOff,
  Mail,
  Search,
  Trash2,
  X,
} from "lucide-react";

import type { Commande } from "@/types/commande";
import CommandeStatusSelect from "@/components/admin/CommandeStatusSelect";
import type { CommandeStatus } from "@/lib/commandes-status";

type Props = {
  commandes: Commande[];
};

type ImagePreviewState = {
  url: string;
  alt: string;
} | null;

const statusOptions = [
  { value: "all", label: "Toutes" },
  { value: "nouvelle", label: "Nouvelle" },
  { value: "en_cours", label: "En cours" },
  { value: "en_attente", label: "En attente" },
  { value: "terminee", label: "Terminée" },
  { value: "annulee", label: "Annulée" },
  { value: "spam", label: "Spam" },
] as const;

function formatDate(date: string) {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  } catch {
    return date;
  }
}

function ImageLightbox({
  preview,
  onClose,
}: {
  preview: ImagePreviewState;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!preview) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [preview, onClose]);

  if (!preview) return null;

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl rounded-4xl border border-white/10 bg-[#111111] p-3 shadow-2xl md:p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-white/80">Aperçu grand format</p>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
            aria-label="Fermer l’aperçu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex max-h-[82vh] min-h-105 items-center justify-center overflow-hidden rounded-3xl bg-[#0b0b0c]">
          <div className="relative h-[82vh] w-full">
            <Image
              src={preview.url}
              alt={preview.alt}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <a
            href={preview.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
          >
            <ExternalLink className="h-4 w-4" />
            Ouvrir l’image
          </a>
        </div>
      </div>
    </div>
  );
}

const actionCls =
  "inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-paper-surface px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-orange-200 hover:bg-orange-50";

/** One compact line per order; tapping it unfolds the message and actions. */
function CommandeRow({
  commande,
  currentStatus,
  expanded,
  deletingId,
  onToggle,
  onDelete,
  onPreview,
  onStatusChange,
}: {
  commande: Commande;
  currentStatus: CommandeStatus;
  expanded: boolean;
  deletingId: number | null;
  onToggle: () => void;
  onDelete: (commandeId: number) => void;
  onPreview: (preview: { url: string; alt: string }) => void;
  onStatusChange: (commandeId: number, status: CommandeStatus) => void;
}) {
  const alt = commande.name || `Commande ${commande.id}`;
  const summary = [commande.project_type, commande.budget, commande.dimensions]
    .filter(Boolean)
    .join(" · ");
  const panelId = `commande-${commande.id}`;

  return (
    <li className={clsx(expanded && "bg-orange-50/30")}>
      <div className="flex items-center gap-2.5 px-2.5 py-2 md:gap-4 md:px-4">
        {commande.image_url ? (
          <button
            type="button"
            onClick={() => onPreview({ url: commande.image_url!, alt })}
            aria-label={`Agrandir l’image de ${alt}`}
            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-paper-base"
          >
            <Image src={commande.image_url} alt="" fill className="object-cover" sizes="48px" />
          </button>
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-paper-base text-neutral-300">
            <ImageOff className="h-4 w-4" aria-hidden />
          </div>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:items-center md:gap-4">
            <span className="block min-w-0">
              <span className="block truncate text-sm font-semibold text-neutral-900">
                {commande.name}
              </span>
              <span className="hidden truncate text-xs text-neutral-500 md:block">
                {commande.email}
              </span>
            </span>
            <span className="block min-w-0">
              <span className="block truncate text-xs font-medium text-neutral-700">
                {summary || "Projet non précisé"}
              </span>
              <span className="block truncate text-xs text-neutral-500">
                {commande.message?.trim() || "Aucun message"}
              </span>
            </span>
          </span>
          {/* Wrapped: a global rule overrides `display` on svg elements. */}
          <span className="hidden shrink-0 text-neutral-400 md:block" aria-hidden>
            <ChevronDown className={clsx("h-4 w-4 transition", expanded && "rotate-180")} />
          </span>
        </button>

        <div className="w-28 shrink-0 md:w-36">
          <CommandeStatusSelect
            compact
            commandeId={commande.id}
            initialStatus={currentStatus}
            onStatusChange={(nextStatus) => onStatusChange(commande.id, nextStatus)}
          />
          <p className="mt-0.5 text-right text-[11px] text-neutral-400">
            {formatDate(commande.created_at)}
          </p>
        </div>
      </div>

      {expanded ? (
        <div id={panelId} className="space-y-2 px-2.5 pb-3 md:px-4">
          <p className="whitespace-pre-line rounded-lg bg-paper-base p-3 text-sm leading-6 text-neutral-700">
            {commande.message?.trim() || "Aucun message"}
          </p>

          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {[
              ["Email", commande.email],
              ["Projet", commande.project_type],
              ["Budget", commande.budget],
              ["Dimensions", commande.dimensions],
            ].map(([label, value]) => (
              <div key={label} className="flex min-w-0 gap-1">
                <dt className="text-neutral-400">{label} :</dt>
                <dd className="min-w-0 break-all font-medium text-neutral-800">
                  {value || "Non précisé"}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-1.5">
            <Link href={`/admin/commandes/${commande.id}`} className={actionCls}>
              <Eye className="h-3.5 w-3.5" />
              Détail
            </Link>
            <a href={`mailto:${commande.email}?subject=Suivi de votre commande #${commande.id}`} className={actionCls}>
              <Mail className="h-3.5 w-3.5" />
              Email
            </a>
            {commande.file_url ? (
              <a href={commande.file_url} target="_blank" rel="noreferrer" className={actionCls}>
                <Download className="h-3.5 w-3.5" />
                Fichier
              </a>
            ) : null}
            <button
              type="button"
              disabled={deletingId === commande.id}
              onClick={() => onDelete(commande.id)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-paper-surface px-3 py-1.5 text-xs! font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deletingId === commande.id ? "Suppression..." : "Supprimer"}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function DashboardCommandes({ commandes }: Props) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [imagePreview, setImagePreview] = useState<ImagePreviewState>(null);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [localStatuses, setLocalStatuses] = useState<Record<number, CommandeStatus>>(
    () =>
      Object.fromEntries(
        commandes.map((commande) => [
          commande.id,
          (commande.status ?? "nouvelle") as CommandeStatus,
        ]),
      ),
  );

  const normalizedQuery = query.trim().toLowerCase();

  const visibleCommandes = useMemo(() => {
    const deletedIdsSet = new Set(deletedIds);
    return commandes.filter((commande) => !deletedIdsSet.has(commande.id));
  }, [commandes, deletedIds]);

  const filteredCommandes = useMemo(() => {
    return visibleCommandes.filter((commande) => {
      const searchable = [
        commande.name,
        commande.email,
        commande.project_type ?? "",
        commande.budget ?? "",
        commande.dimensions ?? "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesQuery = searchable.includes(normalizedQuery);
      const currentStatus = localStatuses[commande.id] ?? "nouvelle";
      // "Tous" means every real order: spam only shows under its own filter.
      const matchesStatus =
        statusFilter === "all"
          ? currentStatus !== "spam"
          : currentStatus === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [visibleCommandes, normalizedQuery, statusFilter, localStatuses]);

  // Orders per filter chip; "Toutes" leaves spam out, like the list does.
  const counts = useMemo(() => {
    const result: Record<string, number> = { all: 0 };
    for (const commande of visibleCommandes) {
      const status = localStatuses[commande.id] ?? "nouvelle";
      result[status] = (result[status] ?? 0) + 1;
      if (status !== "spam") result.all += 1;
    }
    return result;
  }, [visibleCommandes, localStatuses]);

  function updateLocalStatus(commandeId: number, status: CommandeStatus) {
    setLocalStatuses((prev) => ({
      ...prev,
      [commandeId]: status,
    }));
  }

  async function handleDelete(commandeId: number) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette commande ? Cette action est irréversible.",
    );

    if (!confirmed) return;

    try {
      setDeletingId(commandeId);

      const response = await fetch(`/api/admin/commandes/${commandeId}`, {
        method: "DELETE",
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(result?.error || "Impossible de supprimer la commande.");
      }

      setDeletedIds((prev) => [...prev, commandeId]);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant la suppression.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl font-semibold text-neutral-950">Commandes</h1>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              placeholder="Nom, email, projet, budget…"
              aria-label="Rechercher une commande"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 bg-paper-surface py-2 pl-9 pr-3 text-base outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100 sm:text-sm"
            />
          </div>
        </div>

        {/* Counters double as filters. */}
        <div role="group" aria-label="Filtrer par statut" className="flex gap-1.5 overflow-x-auto pb-1">
          {statusOptions.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                aria-pressed={active}
                className={clsx(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  active
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-paper-surface text-neutral-600 hover:border-neutral-400",
                )}
              >
                {option.label}
                <span className={clsx("font-semibold", active ? "text-white" : "text-neutral-900")}>
                  {counts[option.value] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {filteredCommandes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-paper-surface/70 p-8 text-center">
            <p className="font-medium text-neutral-700">Aucune commande trouvée</p>
            <p className="mt-1 text-sm text-neutral-500">Essaie un autre mot-clé ou un autre filtre.</p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-200/70 overflow-hidden rounded-2xl border border-black/5 bg-paper-surface shadow-sm">
            {filteredCommandes.map((commande) => (
              <CommandeRow
                key={commande.id}
                commande={commande}
                currentStatus={localStatuses[commande.id] ?? "nouvelle"}
                expanded={expandedId === commande.id}
                deletingId={deletingId}
                onToggle={() => setExpandedId((id) => (id === commande.id ? null : commande.id))}
                onDelete={handleDelete}
                onPreview={(preview) => setImagePreview(preview)}
                onStatusChange={updateLocalStatus}
              />
            ))}
          </ul>
        )}
      </div>

      <ImageLightbox
        preview={imagePreview}
        onClose={() => setImagePreview(null)}
      />
    </>
  );
}

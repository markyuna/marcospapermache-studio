"use client";

// Admin gallery: the artworks come first; the creation form opens on demand.

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ExternalLink, Plus, Search, Star, X } from "lucide-react";

import CreateArtworkForm from "@/components/admin/CreateArtworkForm";

export type GalleryArtwork = {
  id: number;
  title: string;
  slug: string;
  category: string | null;
  year: number | null;
  price: string | null;
  isFeatured: boolean;
  coverUrl: string | null;
};

export default function ArtworkGallery({ artworks }: { artworks: GalleryArtwork[] }) {
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const filtered = artworks.filter((artwork) =>
    [artwork.title, artwork.category, artwork.year, artwork.price]
      .join(" ")
      .toLowerCase()
      .includes(needle)
  );

  return (
    <main className="min-h-screen bg-paper-base px-3 py-4 md:px-8 md:py-6">
      <div className="mx-auto max-w-7xl space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-neutral-950">Galerie</h1>
          <span className="rounded-full bg-paper-surface px-2.5 py-0.5 text-xs font-medium text-neutral-600 ring-1 ring-black/5">
            {filtered.length}
          </span>

          <button
            type="button"
            onClick={() => setShowForm((open) => !open)}
            aria-expanded={showForm}
            aria-controls="create-artwork"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-3 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 sm:order-last sm:ml-0"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Fermer" : "Ajouter une œuvre"}
          </button>

          <div className="relative w-full sm:ml-auto sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher une œuvre…"
              aria-label="Rechercher une œuvre"
              className="w-full rounded-lg border border-neutral-200 bg-paper-surface py-2 pl-9 pr-3 text-base outline-none focus:border-neutral-400 sm:text-sm"
            />
          </div>
        </div>

        {/* Kept mounted so closing the panel doesn't lose what was typed. */}
        <div id="create-artwork" className={clsx("max-w-3xl", !showForm && "hidden")}>
          <CreateArtworkForm />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-paper-surface px-6 py-12 text-center text-sm text-neutral-400">
            {artworks.length === 0
              ? "Aucune œuvre enregistrée pour le moment."
              : "Aucune œuvre ne correspond à la recherche."}
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {filtered.map((artwork) => (
              <li
                key={artwork.id}
                className="group relative overflow-hidden rounded-xl border border-black/5 bg-paper-surface shadow-sm transition hover:shadow-md"
              >
                <Link href={`/admin/artworks/${artwork.id}`} className="block">
                  <div className="relative aspect-square bg-paper-base">
                    {artwork.coverUrl ? (
                      <Image
                        src={artwork.coverUrl}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 33vw"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11px] text-neutral-400">
                        Aucune image
                      </div>
                    )}

                    {artwork.isFeatured ? (
                      <span
                        title="Mise en avant"
                        className="absolute left-1.5 top-1.5 rounded-full bg-amber-400 p-1 text-neutral-900 shadow"
                      >
                        <Star className="h-3 w-3 fill-current" />
                        <span className="sr-only">Mise en avant</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="px-2 py-1.5">
                    <h2 className="truncate text-xs font-semibold text-neutral-900">
                      {artwork.title}
                    </h2>
                    <p className="truncate text-[11px] text-neutral-500">
                      {[artwork.year, artwork.price].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                </Link>

                <Link
                  href={`/fr/sculptures/${artwork.slug}`}
                  target="_blank"
                  aria-label={`Voir « ${artwork.title} » sur le site`}
                  className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-neutral-700 shadow transition hover:bg-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

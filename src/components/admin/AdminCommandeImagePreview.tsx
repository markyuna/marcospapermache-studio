"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";

type AdminCommandeImagePreviewProps = {
  imageUrl: string;
  alt: string;
};

export default function AdminCommandeImagePreview({
  imageUrl,
  alt,
}: AdminCommandeImagePreviewProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <div className="rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-neutral-900">Image envoyée</h2>
          <a
            href={imageUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ouvrir l’image
          </a>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group relative block w-full overflow-hidden rounded-2xl border border-neutral-200 bg-paper-base text-left transition hover:border-orange-200"
        >
          <div className="relative h-[220px] w-full md:h-[360px]">
            <Image
              src={imageUrl}
              alt={alt}
              fill
              className="object-contain transition duration-300 group-hover:scale-[1.01]"
              sizes="(max-width: 1280px) 100vw, 900px"
            />
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-black/55 via-black/20 to-transparent px-4 py-5 opacity-0 transition duration-300 group-hover:opacity-100">
            <span className="rounded-full border border-white/20 bg-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
              Cliquer pour agrandir
            </span>
          </div>
        </button>
      </div>

      {isOpen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-6xl rounded-[2rem] border border-white/10 bg-[#111111] p-3 shadow-2xl md:p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-white/80">Aperçu grand format</p>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
                aria-label="Fermer l’aperçu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex max-h-[82vh] min-h-[420px] items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#0b0b0c]">
              <div className="relative h-[82vh] w-full">
                <Image
                  src={imageUrl}
                  alt={alt}
                  fill
                  className="object-contain"
                  sizes="100vw"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
// src/components/ui/Lightbox.tsx

"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, Loader2, X } from "lucide-react";
import clsx from "clsx";
import { useTranslations } from "next-intl";

type LightboxImage = {
  src: string;
  alt?: string;
};

type Props = {
  images: LightboxImage[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  showDownload?: boolean;
  downloadLabel?: string;
};

export default function Lightbox({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
  showDownload = false,
  downloadLabel,
}: Props) {
  const t = useTranslations("ImageGallery");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  const [isDownloading, setIsDownloading] = useState(false);
  const safeInitialIndex = useMemo(() => {
    if (!images.length) return 0;
    if (initialIndex < 0) return 0;
    if (initialIndex >= images.length) return images.length - 1;

    return initialIndex;
  }, [images.length, initialIndex]);

  const [sessionIndex, setSessionIndex] = useState<number | null>(null);

  const currentIndex = sessionIndex ?? safeInitialIndex;
  const image = images[currentIndex];

  const handleClose = useCallback(() => {
    setSessionIndex(null);
    onClose();
  }, [onClose]);

  const goToPrevious = useCallback(() => {
    if (images.length <= 1) return;

    setSessionIndex((current) => {
      const baseIndex = current ?? safeInitialIndex;

      return baseIndex === 0 ? images.length - 1 : baseIndex - 1;
    });
  }, [images.length, safeInitialIndex]);

  const goToNext = useCallback(() => {
    if (images.length <= 1) return;

    setSessionIndex((current) => {
      const baseIndex = current ?? safeInitialIndex;

      return baseIndex === images.length - 1 ? 0 : baseIndex + 1;
    });
  }, [images.length, safeInitialIndex]);

  function goToIndex(nextIndex: number) {
    setSessionIndex(nextIndex);
  }

  async function handleDownload(imageSrc: string, imageAlt?: string) {
    setIsDownloading(true);

    try {
      const response = await fetch(imageSrc);
      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
      const fileName = `${(imageAlt || "image").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 60)}.${extension}`;

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch {
      // Cross-origin fetch failed (e.g. CORS) — fall back to opening the image directly
      window.open(imageSrc, "_blank", "noopener,noreferrer");
    } finally {
      setIsDownloading(false);
    }
  }

  useEffect(() => {
    if (!isOpen) {
      if (typeof document !== "undefined") {
        delete document.body.dataset.lightboxOpen;
        delete document.documentElement.dataset.lightboxOpen;
      }

      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;

    document.body.dataset.lightboxOpen = "true";
    document.documentElement.dataset.lightboxOpen = "true";
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    previouslyFocusedElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    function getFocusableElements() {
      if (!dialogRef.current) return [];

      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleClose();
        return;
      }

      if (event.key === "Tab") {
        const focusable = getFocusableElements();
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }

        return;
      }

      if (images.length > 1 && event.key === "ArrowLeft") {
        goToPrevious();
        return;
      }

      if (images.length > 1 && event.key === "ArrowRight") {
        goToNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
      delete document.body.dataset.lightboxOpen;
      delete document.documentElement.dataset.lightboxOpen;

      if (
        previouslyFocusedElementRef.current &&
        document.contains(previouslyFocusedElementRef.current)
      ) {
        previouslyFocusedElementRef.current.focus();
      }
    };
  }, [isOpen, images.length, handleClose, goToPrevious, goToNext]);

  if (!isOpen || !images.length || !image || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[999999] bg-black/92 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t("fullScreen")}
      onClick={handleClose}
    >
      <div className="pointer-events-none absolute inset-0 opacity-90">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(215,188,150,0.08),transparent_42%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.04),transparent_30%)]" />
      </div>

      {showDownload ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleDownload(image.src, image.alt);
          }}
          disabled={isDownloading}
          className="absolute right-[4.25rem] top-4 z-[1000001] inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur-md transition duration-300 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60 md:right-[4.75rem] md:top-6"
          aria-label={downloadLabel ?? t("download")}
        >
          {isDownloading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Download className="h-5 w-5" />
          )}
        </button>
      ) : null}

      <button
        ref={closeButtonRef}
        type="button"
        onClick={handleClose}
        className="absolute right-4 top-4 z-[1000001] inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur-md transition duration-300 hover:bg-white/15 md:right-6 md:top-6"
        aria-label={t("close")}
      >
        <X className="h-5 w-5" />
      </button>

      {images.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goToPrevious();
            }}
            className="absolute left-3 top-1/2 z-[1000001] inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur-md transition duration-300 hover:bg-white/15 md:left-6"
            aria-label={t("previousImage")}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goToNext();
            }}
            className="absolute right-3 top-1/2 z-[1000001] inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur-md transition duration-300 hover:bg-white/15 md:right-6"
            aria-label={t("nextImage")}
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      ) : null}

      <div className="relative z-[1000000] flex h-dvh w-full flex-col px-4 py-4 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center">
          <div className="flex flex-1 items-center justify-center">
            <div
              className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[32px] border border-white/8 bg-white/[0.03] px-2 py-2 shadow-[0_30px_120px_rgba(0,0,0,0.45)] sm:px-4 sm:py-4 lg:px-6 lg:py-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative h-full min-h-0 w-full animate-[lightbox-fade-in_0.35s_ease]">
                <Image
                  key={image.src}
                  src={image.src}
                  alt={image.alt || ""}
                  fill
                  priority
                  unoptimized
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
            </div>
          </div>

          <div
            className="mt-4 flex w-full items-center justify-between gap-4 text-white/90"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">
                {t("label")}
              </p>

              <h3 className="mt-1 truncate text-lg font-medium">
                {image.alt || t("untitled")}
              </h3>
            </div>

            {images.length > 1 ? (
              <div className="shrink-0 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm backdrop-blur-md">
                {currentIndex + 1} / {images.length}
              </div>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div
              className="mt-4 flex gap-3 overflow-x-auto pb-1"
              onClick={(event) => event.stopPropagation()}
            >
              {images.map((thumbnail, thumbnailIndex) => (
                <button
                  key={`${thumbnail.src}-${thumbnailIndex}`}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    goToIndex(thumbnailIndex);
                  }}
                  className={clsx(
                    "relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border transition duration-300",
                    thumbnailIndex === currentIndex
                      ? "border-white/50 opacity-100 shadow-[0_12px_30px_rgba(0,0,0,0.4)]"
                      : "border-white/15 opacity-55 hover:opacity-100"
                  )}
                  aria-label={t("showInGallery", {
                    number: thumbnailIndex + 1,
                  })}
                  aria-pressed={thumbnailIndex === currentIndex ? "true" : "false"}
                >
                  <Image
                    src={thumbnail.src}
                    alt={
                      thumbnail.alt ||
                      t("imageNumber", { number: thumbnailIndex + 1 })
                    }
                    fill
                    unoptimized
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
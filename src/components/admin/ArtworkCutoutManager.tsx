"use client";

// src/components/admin/ArtworkCutoutManager.tsx
// Admin card for the "Voir chez moi" cut-out: upload / replace / remove the
// transparent image of the sculpture, and show the real height that the room
// preview will use.

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sofa, Trash2, Upload } from "lucide-react";

import { resolveHeightCm } from "@/lib/room-preview/dimensions";

type Props = {
  artworkId: string;
  title: string;
  cutoutUrl: string | null;
  dimensions: string | null;
};

const UPLOAD_MAX_SIDE = 1800;
const UPLOAD_TARGET_BYTES = 3.5 * 1024 * 1024;

const labelCls = "text-xs font-medium uppercase tracking-[0.1em] text-neutral-500";

const checkerboard = {
  backgroundColor: "#fff",
  backgroundImage:
    "linear-gradient(45deg,#eee 25%,transparent 25%),linear-gradient(-45deg,#eee 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#eee 75%),linear-gradient(-45deg,transparent 75%,#eee 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
};

/** Shrinks big files in the browser (Vercel caps request bodies at 4.5 MB). */
async function prepareForUpload(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Image illisible par le navigateur."));
      image.src = url;
    });

    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (file.size <= UPLOAD_TARGET_BYTES && longest <= UPLOAD_MAX_SIDE) return file;

    const k = Math.min(1, UPLOAD_MAX_SIDE / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);

    // WebP keeps the transparency and is much lighter than PNG; browsers that
    // can't encode it fall back to PNG on their own.
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Conversion impossible."))),
        "image/webp",
        0.92
      )
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ArtworkCutoutManager({ artworkId, title, cutoutUrl, dimensions }: Props) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"upload" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [aspect, setAspect] = useState<number | null>(null);

  const heightCm = aspect ? resolveHeightCm(dimensions, aspect) : null;
  const disabled = Boolean(busy) || isRefreshing;

  async function call(method: "POST" | "DELETE", body?: FormData) {
    const response = await fetch(`/api/admin/artworks/${artworkId}/cutout`, { method, body });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) throw new Error(payload?.error || "Erreur serveur.");
  }

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setError(null);
    setFeedback(null);
    setBusy("upload");
    try {
      const blob = await prepareForUpload(file);
      const formData = new FormData();
      formData.append("image", blob, file.name);
      await call("POST", formData);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setFeedback("Détourage enregistré : le bouton « Voir chez moi » est actif.");
      startTransition(() => router.refresh());
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Erreur pendant l’upload.");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Supprimer le détourage ? Le bouton « Voir chez moi » disparaîtra.")) return;
    setError(null);
    setFeedback(null);
    setBusy("delete");
    try {
      await call("DELETE");
      setAspect(null);
      setFeedback("Détourage supprimé.");
      startTransition(() => router.refresh());
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Erreur pendant la suppression.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-2xl border border-black/5 bg-paper-surface p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className={labelCls}>Voir chez moi (détourage)</p>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            cutoutUrl ? "bg-emerald-50 text-emerald-700" : "bg-[#f6efe5] text-neutral-600"
          }`}
        >
          {cutoutUrl ? "Actif" : "Inactif"}
        </span>
      </div>

      <p className="mb-4 text-xs leading-5 text-neutral-500">
        Image de la sculpture <strong>sur fond transparent</strong> (PNG ou WebP). Les visiteurs la
        placent sur une photo de leur intérieur. Astuce : sur iPhone ou Mac, ouvre la photo, appui
        long (ou clic droit) sur la sculpture → « Copier le sujet » / « Partager », puis enregistre en
        PNG. Les marges vides sont recadrées automatiquement.
      </p>

      {cutoutUrl ? (
        <div className="mb-4 space-y-3">
          <div className="flex h-48 items-center justify-center overflow-hidden rounded-xl p-3" style={checkerboard}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cutoutUrl}
              alt={`Détourage — ${title}`}
              className="max-h-full max-w-full object-contain"
              onLoad={(event) =>
                setAspect(event.currentTarget.naturalHeight / event.currentTarget.naturalWidth)
              }
            />
          </div>

          {aspect ? (
            heightCm ? (
              <p className="text-xs text-neutral-600">
                Hauteur réelle utilisée : <strong>{heightCm} cm</strong>
                {dimensions ? <> (d’après « {dimensions} »)</> : null}
              </p>
            ) : (
              <p className="text-xs text-amber-700">
                Dimensions non reconnues : l’option « Taille réelle » ne sera pas proposée. Renseigne
                par ex. « 50 x 70 cm ».
              </p>
            )
          ) : null}

          <button
            type="button"
            onClick={handleDelete}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Supprimer le détourage
          </button>
        </div>
      ) : null}

      <form onSubmit={handleUpload} className="space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/webp"
          disabled={disabled}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full rounded-xl border border-dashed border-neutral-300 bg-paper-base px-3 py-3 text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || !file}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : cutoutUrl ? <Upload className="h-4 w-4" /> : <Sofa className="h-4 w-4" />}
          {cutoutUrl ? "Remplacer le détourage" : "Activer « Voir chez moi »"}
        </button>
      </form>

      {feedback ? <p className="mt-3 text-xs text-emerald-700">{feedback}</p> : null}
      {error ? <p className="mt-3 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

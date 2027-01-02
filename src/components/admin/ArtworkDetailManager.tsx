"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Save,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

import {
  ARTWORK_FIELDS,
  readArtworkFields,
  toFieldText,
  type ArtworkField,
  type ArtworkFieldValues,
} from "@/lib/artwork-fields";
import { uploadImagesOneByOne } from "@/lib/upload-images";
import ArtworkCutoutManager from "@/components/admin/ArtworkCutoutManager";

type ArtworkImage = {
  id: string;
  artwork_id: string;
  storage_path: string | null;
  image_url: string;
  alt_text: string | null;
  position: number | null;
  is_cover: boolean;
  created_at: string;
};

type ArtworkStoryImage = {
  id: string;
  artwork_id: string;
  storage_path: string | null;
  image_url: string;
  alt_text: string | null;
  position: number;
  created_at: string;
};

type Artwork = {
  id: string;

  title: string;
  title_en: string | null;
  title_es: string | null;

  slug: string;

  category: string | null;
  category_en: string | null;
  category_es: string | null;

  year: number | null;

  description: string | null;
  description_en: string | null;
  description_es: string | null;

  subtitle: string | null;
  subtitle_en: string | null;
  subtitle_es: string | null;

  dimensions: string | null;
  price: string | null;

  materials: string | null;
  materials_en: string | null;
  materials_es: string | null;

  availability: string | null;
  availability_en: string | null;
  availability_es: string | null;

  etsy_url: string | null;
  is_featured: boolean | null;
  created_at?: string;

  story_title: string | null;
  story_title_en: string | null;
  story_title_es: string | null;
  story_content: string | null;
  story_content_en: string | null;
  story_content_es: string | null;
  story_video_url: string | null;
  cutout_url: string | null;

  artwork_images: ArtworkImage[];
  artwork_story_images: ArtworkStoryImage[];
};

type Props = {
  artwork: Artwork;
};

type ApiSuccess<T = unknown> = {
  success: true;
  data?: T;
  [key: string]: unknown;
};

type ApiError = {
  error?: string;
  message?: string;
  [key: string]: unknown;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

async function parseApiResponse<T = ApiSuccess>(
  response: Response,
  fallbackMessage: string
): Promise<T> {
  const rawText = await response.text();

  let parsed: T | ApiError | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T | ApiError;
    } catch {
      throw new Error(
        "Le serveur a renvoyé une réponse invalide. Vérifie que la route API existe bien et retourne du JSON."
      );
    }
  }

  if (!response.ok) {
    const apiError =
      parsed &&
      typeof parsed === "object" &&
      ("error" in parsed || "message" in parsed)
        ? (parsed as ApiError)
        : null;

    throw new Error(apiError?.error || apiError?.message || fallbackMessage);
  }

  return (parsed ?? ({ success: true } as T)) as T;
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type Lang = "fr" | "en" | "es";
type Section = "infos" | "textes" | "atelier" | "photos";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "infos", label: "Infos" },
  { id: "textes", label: "Textes" },
  { id: "atelier", label: "Atelier" },
  { id: "photos", label: "Photos" },
];

function LangTabs({ value, onChange }: { value: Lang; onChange: (lang: Lang) => void }) {
  return (
    <div className="mb-3 flex w-fit gap-1 rounded-lg border border-neutral-200 bg-paper-base p-1">
      {(["fr", "en", "es"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => onChange(lang)}
          aria-pressed={value === lang}
          className={`rounded-md px-4 py-1 text-xs font-medium transition ${
            value === lang
              ? "bg-paper-surface text-neutral-900 shadow-sm"
              : "text-neutral-400 hover:text-neutral-700"
          }`}
        >
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function isValidHttpUrl(value: string) {
  return /^https?:\/\/.+/i.test(value);
}

function parseYearValue(value: string): number | null {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return null;
  }

  const parsedValue = Number(trimmedValue);

  if (
    Number.isNaN(parsedValue) ||
    !Number.isFinite(parsedValue) ||
    !Number.isInteger(parsedValue) ||
    parsedValue <= 0
  ) {
    return null;
  }

  return parsedValue;
}

export default function ArtworkDetailManager({ artwork }: Props) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(artwork.title);
  const [titleEn, setTitleEn] = useState(artwork.title_en ?? "");
  const [titleEs, setTitleEs] = useState(artwork.title_es ?? "");

  const [slug, setSlug] = useState(artwork.slug);

  const [category, setCategory] = useState(artwork.category ?? "");
  const [categoryEn, setCategoryEn] = useState(artwork.category_en ?? "");
  const [categoryEs, setCategoryEs] = useState(artwork.category_es ?? "");

  const [year, setYear] = useState(artwork.year?.toString() ?? "");

  const [subtitle, setSubtitle] = useState(artwork.subtitle ?? "");
  const [subtitleEn, setSubtitleEn] = useState(artwork.subtitle_en ?? "");
  const [subtitleEs, setSubtitleEs] = useState(artwork.subtitle_es ?? "");

  const [description, setDescription] = useState(artwork.description ?? "");
  const [descriptionEn, setDescriptionEn] = useState(
    artwork.description_en ?? ""
  );
  const [descriptionEs, setDescriptionEs] = useState(
    artwork.description_es ?? ""
  );

  const [dimensions, setDimensions] = useState(artwork.dimensions ?? "");
  const [price, setPrice] = useState(artwork.price ?? "");

  const [materials, setMaterials] = useState(artwork.materials ?? "");
  const [materialsEn, setMaterialsEn] = useState(artwork.materials_en ?? "");
  const [materialsEs, setMaterialsEs] = useState(artwork.materials_es ?? "");

  const [availability, setAvailability] = useState(artwork.availability ?? "");
  const [availabilityEn, setAvailabilityEn] = useState(
    artwork.availability_en ?? ""
  );
  const [availabilityEs, setAvailabilityEs] = useState(
    artwork.availability_es ?? ""
  );

  const [etsyUrl, setEtsyUrl] = useState(artwork.etsy_url ?? "");
  const [isFeatured, setIsFeatured] = useState(Boolean(artwork.is_featured));

  const [storyTitle, setStoryTitle] = useState(artwork.story_title ?? "");
  const [storyTitleEn, setStoryTitleEn] = useState(artwork.story_title_en ?? "");
  const [storyTitleEs, setStoryTitleEs] = useState(artwork.story_title_es ?? "");
  const [storyContent, setStoryContent] = useState(artwork.story_content ?? "");
  const [storyContentEn, setStoryContentEn] = useState(artwork.story_content_en ?? "");
  const [storyContentEs, setStoryContentEs] = useState(artwork.story_content_es ?? "");
  const [storyVideoUrl, setStoryVideoUrl] = useState(artwork.story_video_url ?? "");

  /** Each editable column: what the form holds, and how to change it. */
  const fields: Record<ArtworkField, [string, (value: string) => void]> = {
    title: [title, setTitle],
    title_en: [titleEn, setTitleEn],
    title_es: [titleEs, setTitleEs],
    slug: [slug, setSlug],
    category: [category, setCategory],
    category_en: [categoryEn, setCategoryEn],
    category_es: [categoryEs, setCategoryEs],
    year: [year, setYear],
    subtitle: [subtitle, setSubtitle],
    subtitle_en: [subtitleEn, setSubtitleEn],
    subtitle_es: [subtitleEs, setSubtitleEs],
    description: [description, setDescription],
    description_en: [descriptionEn, setDescriptionEn],
    description_es: [descriptionEs, setDescriptionEs],
    dimensions: [dimensions, setDimensions],
    price: [price, setPrice],
    materials: [materials, setMaterials],
    materials_en: [materialsEn, setMaterialsEn],
    materials_es: [materialsEs, setMaterialsEs],
    availability: [availability, setAvailability],
    availability_en: [availabilityEn, setAvailabilityEn],
    availability_es: [availabilityEs, setAvailabilityEs],
    etsy_url: [etsyUrl, setEtsyUrl],
    is_featured: [
      String(isFeatured),
      (value) => setIsFeatured(value === "true"),
    ],
    story_title: [storyTitle, setStoryTitle],
    story_title_en: [storyTitleEn, setStoryTitleEn],
    story_title_es: [storyTitleEs, setStoryTitleEs],
    story_content: [storyContent, setStoryContent],
    story_content_en: [storyContentEn, setStoryContentEn],
    story_content_es: [storyContentEs, setStoryContentEs],
    story_video_url: [storyVideoUrl, setStoryVideoUrl],
  };

  // What was stored when each field was last read. Only the fields that differ
  // from it are sent, so a page left open cannot bring old texts back.
  const [stored, setStored] = useState(() => readArtworkFields(artwork));
  const [shownArtwork, setShownArtwork] = useState(artwork);

  // After a refresh, the fields without unsaved edits take the latest values.
  if (artwork !== shownArtwork) {
    const latest = readArtworkFields(artwork);
    const nextStored = { ...stored };

    for (const field of ARTWORK_FIELDS) {
      const [value, setValue] = fields[field];
      if (toFieldText(field, value) !== stored[field]) continue;

      nextStored[field] = latest[field];
      if (latest[field] !== stored[field]) setValue(latest[field]);
    }

    setShownArtwork(artwork);
    setStored(nextStored);
  }

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedStoryFiles, setSelectedStoryFiles] = useState<File[]>([]);

  const [isSavingArtwork, setIsSavingArtwork] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingStory, setIsUploadingStory] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [processingImageId, setProcessingImageId] = useState<string | null>(null);
  const [processingStoryImageId, setProcessingStoryImageId] = useState<string | null>(null);
  const [isDeletingArtwork, setIsDeletingArtwork] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeLang, setActiveLang] = useState<Lang>("fr");
  const [section, setSection] = useState<Section>("infos");

  const sortedImages = useMemo(() => {
    return [...artwork.artwork_images].sort((a, b) => {
      if (a.is_cover !== b.is_cover) {
        return Number(b.is_cover) - Number(a.is_cover);
      }

      const posA = a.position ?? 9999;
      const posB = b.position ?? 9999;

      if (posA !== posB) {
        return posA - posB;
      }

      return (
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    });
  }, [artwork.artwork_images]);

  const imageCount = artwork.artwork_images.length;
  const oldFormatCount = [
    ...artwork.artwork_images,
    ...artwork.artwork_story_images,
  ].filter((image) => !/\.webp(\?|$)/i.test(image.image_url)).length;

  const isBusy =
    isSavingArtwork ||
    isUploading ||
    isUploadingStory ||
    isOptimizing ||
    isDeletingArtwork ||
    Boolean(processingImageId) ||
    Boolean(processingStoryImageId) ||
    isRefreshing;

  function refreshPage() {
    startTransition(() => {
      router.refresh();
    });
  }

  function resetMessages() {
    setFeedback(null);
    setErrorMessage(null);
  }

  function clearSelectedFiles() {
    setSelectedFiles([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function clearSelectedStoryFiles() {
    setSelectedStoryFiles([]);

    if (storyFileInputRef.current) {
      storyFileInputRef.current.value = "";
    }
  }

  function handleTitleChange(value: string) {
    setTitle(value);

    if (!slug.trim() || slug === normalizeSlug(title)) {
      setSlug(normalizeSlug(value));
    }
  }

  async function handleSaveArtwork(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetMessages();

    const trimmedTitle = title.trim();
    const trimmedSlug =
      slug.trim() === stored.slug ? stored.slug : normalizeSlug(slug);
    const trimmedEtsyUrl = etsyUrl.trim();
    const trimmedYear = year.trim();

    if (!trimmedTitle) {
      setErrorMessage("Le titre français est requis.");
      return;
    }

    if (!trimmedSlug) {
      setErrorMessage("Le slug est requis.");
      return;
    }

    if (trimmedYear && parseYearValue(trimmedYear) === null) {
      setErrorMessage("L’année doit être un nombre valide.");
      return;
    }

    if (trimmedEtsyUrl && !isValidHttpUrl(trimmedEtsyUrl)) {
      setErrorMessage("L’URL Etsy doit être une URL valide.");
      return;
    }

    if (storyVideoUrl.trim() && !isValidHttpUrl(storyVideoUrl.trim())) {
      setErrorMessage("L’URL vidéo doit être une URL valide.");
      return;
    }

    const changes: Partial<ArtworkFieldValues> = {};
    const expected: Partial<ArtworkFieldValues> = {};

    for (const field of ARTWORK_FIELDS) {
      const value =
        field === "slug" ? trimmedSlug : toFieldText(field, fields[field][0]);
      if (value === stored[field]) continue;

      changes[field] = value;
      expected[field] = stored[field];
    }

    if (Object.keys(changes).length === 0) {
      setFeedback("Aucune modification à enregistrer.");
      return;
    }

    try {
      setIsSavingArtwork(true);

      const response = await fetch(`/api/admin/artworks/${artwork.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ changes, expected }),
      });

      await parseApiResponse(response, "Impossible de mettre à jour l’œuvre.");

      setSlug(trimmedSlug);
      setStored({ ...stored, ...changes });
      setFeedback("Œuvre mise à jour avec succès.");
      refreshPage();
    } catch (error) {
      setErrorMessage(
        getErrorMessage(
          error,
          "Une erreur est survenue lors de la mise à jour."
        )
      );
    } finally {
      setIsSavingArtwork(false);
    }
  }

  async function handleUploadImages(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetMessages();

    if (selectedFiles.length === 0) {
      setErrorMessage("Sélectionne au moins une image.");
      return;
    }

    try {
      setIsUploading(true);

      await uploadImagesOneByOne(
        `/api/admin/artworks/${artwork.id}/images`,
        selectedFiles,
        (response) => parseApiResponse(response, "Impossible d’ajouter les images."),
        (sent) => setSelectedFiles((files) => files.filter((file) => file !== sent))
      );

      clearSelectedFiles();
      setFeedback("Images ajoutées avec succès.");
      refreshPage();
    } catch (error) {
      refreshPage();
      setErrorMessage(
        getErrorMessage(error, "Une erreur est survenue pendant l’upload.")
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSetCover(imageId: string) {
    resetMessages();

    try {
      setProcessingImageId(imageId);

      const response = await fetch(
        `/api/admin/artworks/${artwork.id}/images/${imageId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "set-cover",
          }),
        }
      );

      await parseApiResponse(
        response,
        "Impossible de définir cette image comme cover."
      );

      setFeedback("Image de couverture mise à jour.");
      refreshPage();
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Une erreur est survenue."));
    } finally {
      setProcessingImageId(null);
    }
  }

  async function handleDeleteImage(imageId: string) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette image ?"
    );

    if (!confirmed) {
      return;
    }

    resetMessages();

    try {
      setProcessingImageId(imageId);

      const response = await fetch(
        `/api/admin/artworks/${artwork.id}/images/${imageId}`,
        {
          method: "DELETE",
        }
      );

      await parseApiResponse(response, "Impossible de supprimer l’image.");

      setFeedback("Image supprimée avec succès.");
      refreshPage();
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Une erreur est survenue."));
    } finally {
      setProcessingImageId(null);
    }
  }

  async function handleDeleteArtwork() {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette œuvre et toutes ses images ?"
    );

    if (!confirmed) {
      return;
    }

    resetMessages();

    try {
      setIsDeletingArtwork(true);

      const response = await fetch(`/api/admin/artworks/${artwork.id}`, {
        method: "DELETE",
      });

      await parseApiResponse(response, "Impossible de supprimer l’œuvre.");

      router.push("/admin/artworks");
      router.refresh();
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Une erreur est survenue."));
    } finally {
      setIsDeletingArtwork(false);
    }
  }

  async function handleOptimizeImages() {
    resetMessages();

    try {
      setIsOptimizing(true);

      const response = await fetch(
        `/api/admin/artworks/${artwork.id}/optimize-images`,
        { method: "POST" }
      );
      const result = await parseApiResponse<{ converted: number }>(
        response,
        "Impossible de convertir les images."
      );

      setFeedback(`${result.converted} image(s) convertie(s) en WebP.`);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Une erreur est survenue pendant la conversion.")
      );
    } finally {
      refreshPage();
      setIsOptimizing(false);
    }
  }

  async function handleUploadStoryImages(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetMessages();

    if (selectedStoryFiles.length === 0) {
      setErrorMessage("Sélectionne au moins une image.");
      return;
    }

    try {
      setIsUploadingStory(true);

      await uploadImagesOneByOne(
        `/api/admin/artworks/${artwork.id}/story-images`,
        selectedStoryFiles,
        (response) => parseApiResponse(response, "Impossible d'ajouter les images d'atelier."),
        (sent) => setSelectedStoryFiles((files) => files.filter((file) => file !== sent))
      );

      clearSelectedStoryFiles();
      setFeedback("Images d'atelier ajoutées avec succès.");
      refreshPage();
    } catch (error) {
      refreshPage();
      setErrorMessage(getErrorMessage(error, "Une erreur est survenue pendant l'upload."));
    } finally {
      setIsUploadingStory(false);
    }
  }

  async function handleDeleteStoryImage(imageId: string) {
    const confirmed = window.confirm("Voulez-vous vraiment supprimer cette image d'atelier ?");
    if (!confirmed) return;

    resetMessages();

    try {
      setProcessingStoryImageId(imageId);

      const response = await fetch(
        `/api/admin/artworks/${artwork.id}/story-images/${imageId}`,
        { method: "DELETE" }
      );

      await parseApiResponse(response, "Impossible de supprimer l'image.");

      setFeedback("Image supprimée avec succès.");
      refreshPage();
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Une erreur est survenue."));
    } finally {
      setProcessingStoryImageId(null);
    }
  }

  const inputCls = "w-full rounded-lg border border-neutral-200 bg-paper-surface px-3 py-2 text-base sm:text-sm outline-none transition focus:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-60";
  const labelCls = "text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500";

  return (
    <main className="min-h-screen bg-paper-base px-3 pb-8 md:px-8">
      <div className="mx-auto max-w-7xl">{/* sticky bar sits under the 49px nav */}
        <div className="sticky top-[49px] z-30 -mx-3 mb-3 space-y-2 border-b border-neutral-200 bg-paper-base/95 px-3 py-2 backdrop-blur md:-mx-8 md:px-8">
          <div className="flex items-center gap-2">
            <Link
              href="/admin/artworks"
              aria-label="Retour à la galerie"
              className="rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-neutral-950 md:text-xl">
              {title.trim() || artwork.title}
            </h1>
            <button
              type="button"
              onClick={handleDeleteArtwork}
              disabled={isBusy}
              aria-label="Supprimer l’œuvre"
              title="Supprimer l’œuvre"
              className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeletingArtwork ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </button>
            <button
              type="submit"
              form="artwork-form"
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-3 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingArtwork ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer
            </button>
          </div>

          <div role="group" aria-label="Sections de la fiche" className="flex gap-1">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-pressed={section === item.id}
                className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition sm:flex-none ${
                  section === item.id
                    ? "bg-neutral-200 text-neutral-900"
                    : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                } ${item.id === "photos" ? "lg:hidden" : ""}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {feedback ? (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{feedback}</p>
          ) : null}
          {errorMessage ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p>
          ) : null}
        </div>

        {/* Desktop: fields left, photos always right. Phones: one section at a time. */}
        <div className="grid items-start gap-3 lg:grid-cols-[3fr_2fr]">
          <div className={section === "photos" ? "hidden space-y-3 lg:block" : "space-y-3"}>
            <form id="artwork-form" onSubmit={handleSaveArtwork} noValidate>
              <div className={section === "infos" || section === "photos" ? "rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4" : "hidden"}>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 space-y-1 sm:col-span-1">
                  <label className={labelCls}>Titre (FR) *</label>
                  <input value={title} onChange={(e) => handleTitleChange(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Titre de l’œuvre" />
                </div>
                <div className="col-span-2 space-y-1 sm:col-span-1">
                  <label className={labelCls}>Slug</label>
                  <input value={slug} onChange={(e) => setSlug(normalizeSlug(e.target.value))} disabled={isBusy} className={inputCls} placeholder="slug-de-l-oeuvre" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Année</label>
                  <input type="number" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} disabled={isBusy} className={inputCls} placeholder="2025" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Dimensions</label>
                  <input value={dimensions} onChange={(e) => setDimensions(e.target.value)} disabled={isBusy} className={inputCls} placeholder="50 × 70 cm" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Prix</label>
                  <input value={price} onChange={(e) => setPrice(e.target.value)} disabled={isBusy} className={inputCls} placeholder="2 000 €" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>URL Etsy</label>
                  <input type="url" value={etsyUrl} onChange={(e) => setEtsyUrl(e.target.value)} disabled={isBusy} className={inputCls} placeholder="https://etsy.com/…" />
                </div>
                <div className="col-span-2">
                  <label className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-paper-base px-4 py-3">
                    <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} disabled={isBusy} className="h-4 w-4 rounded border-neutral-300" />
                    <span className="text-sm text-neutral-700">Marquer comme œuvre mise en avant</span>
                  </label>
                </div>
              </div>

                <p className="mt-2 truncate text-xs text-neutral-400">Adresse : /sculptures/{slug || artwork.slug}</p>
              </div>

              <div className={section === "textes" ? "rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4" : "hidden"}>
                <LangTabs value={activeLang} onChange={setActiveLang} />

              {/* FR */}
              {activeLang === "fr" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Sous-titre</label>
                    <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Sculpture murale contemporaine" />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className={labelCls}>Catégorie</label>
                      <input value={category} onChange={(e) => setCategory(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Sculpture murale" />
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Disponibilité</label>
                      <input value={availability} onChange={(e) => setAvailability(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Disponible sur demande" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Matériaux</label>
                    <input value={materials} onChange={(e) => setMaterials(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Papier mâché, carton recyclé…" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Description</label>
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} disabled={isBusy} className={inputCls} placeholder="Description de l’œuvre" />
                  </div>
                </div>
              ) : null}

              {/* EN */}
              {activeLang === "en" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Title (EN)</label>
                    <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Artwork title" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Subtitle</label>
                    <input value={subtitleEn} onChange={(e) => setSubtitleEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Contemporary wall sculpture" />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className={labelCls}>Category</label>
                      <input value={categoryEn} onChange={(e) => setCategoryEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Wall sculpture" />
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Availability</label>
                      <input value={availabilityEn} onChange={(e) => setAvailabilityEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Available on request" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Materials</label>
                    <input value={materialsEn} onChange={(e) => setMaterialsEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Papier-mâché, recycled cardboard…" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Description</label>
                    <textarea value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} rows={4} disabled={isBusy} className={inputCls} placeholder="Artwork description in English" />
                  </div>
                </div>
              ) : null}

              {/* ES */}
              {activeLang === "es" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Título (ES)</label>
                    <input value={titleEs} onChange={(e) => setTitleEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Título de la obra" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Subtítulo</label>
                    <input value={subtitleEs} onChange={(e) => setSubtitleEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Escultura mural contemporánea" />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className={labelCls}>Categoría</label>
                      <input value={categoryEs} onChange={(e) => setCategoryEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Escultura mural" />
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Disponibilidad</label>
                      <input value={availabilityEs} onChange={(e) => setAvailabilityEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Disponible por encargo" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Materiales</label>
                    <input value={materialsEs} onChange={(e) => setMaterialsEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Papel maché, cartón reciclado…" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Descripción</label>
                    <textarea value={descriptionEs} onChange={(e) => setDescriptionEs(e.target.value)} rows={4} disabled={isBusy} className={inputCls} placeholder="Descripción de la obra en español" />
                  </div>
                </div>
              ) : null}
              </div>

              <div className={section === "atelier" ? "rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4" : "hidden"}>
                <p className="mb-2 text-xs text-neutral-400">Histoire de la pièce. Si ces champs sont vides, la section n&apos;apparaît pas sur le site.</p>
                <LangTabs value={activeLang} onChange={setActiveLang} />

              {activeLang === "fr" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Titre de la section (FR)</label>
                    <input value={storyTitle} onChange={(e) => setStoryTitle(e.target.value)} disabled={isBusy} className={inputCls} placeholder="Dans l'atelier" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Texte de l&apos;histoire (FR)</label>
                    <textarea value={storyContent} onChange={(e) => setStoryContent(e.target.value)} rows={5} disabled={isBusy} className={inputCls} placeholder="Raconte comment cette pièce a été créée…" />
                  </div>
                </div>
              ) : null}

              {activeLang === "en" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Section title (EN)</label>
                    <input value={storyTitleEn} onChange={(e) => setStoryTitleEn(e.target.value)} disabled={isBusy} className={inputCls} placeholder="In the studio" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Story text (EN)</label>
                    <textarea value={storyContentEn} onChange={(e) => setStoryContentEn(e.target.value)} rows={5} disabled={isBusy} className={inputCls} placeholder="Tell how this piece was created…" />
                  </div>
                </div>
              ) : null}

              {activeLang === "es" ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className={labelCls}>Título de la sección (ES)</label>
                    <input value={storyTitleEs} onChange={(e) => setStoryTitleEs(e.target.value)} disabled={isBusy} className={inputCls} placeholder="En el atelier" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Texto de la historia (ES)</label>
                    <textarea value={storyContentEs} onChange={(e) => setStoryContentEs(e.target.value)} rows={5} disabled={isBusy} className={inputCls} placeholder="Cuenta cómo se creó esta pieza…" />
                  </div>
                </div>
              ) : null}

              <div className="mt-4 space-y-1">
                <label className={labelCls}>URL vidéo (YouTube ou Vimeo)</label>
                <input type="url" value={storyVideoUrl} onChange={(e) => setStoryVideoUrl(e.target.value)} disabled={isBusy} className={inputCls} placeholder="https://www.youtube.com/watch?v=…" />
              </div>
              </div>
            </form>

            {section === "atelier" ? (
              <div className="space-y-3 rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4">
                <div className="flex items-center justify-between">
                  <p className={labelCls}>Images d&apos;atelier</p>
                  <span className="rounded-full bg-[#f6efe5] px-2.5 py-1 text-xs font-medium text-neutral-600">
                    {artwork.artwork_story_images.length}
                  </span>
                </div>

              {artwork.artwork_story_images.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-200 bg-paper-base py-8 text-center text-sm text-neutral-400">
                  Aucune image d&apos;atelier
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {artwork.artwork_story_images.map((image) => {
                    const isProcessing = processingStoryImageId === image.id;
                    return (
                      <div
                        key={image.id}
                        className="group relative aspect-square overflow-hidden rounded-xl bg-paper-base"
                      >
                        <Image
                          src={image.image_url}
                          alt={image.alt_text || title || artwork.title}
                          fill
                          unoptimized
                          className="object-cover"
                          sizes="(max-width: 1024px) 33vw, 20vw"
                        />

                        <button
                          type="button"
                          onClick={() => handleDeleteStoryImage(image.id)}
                          disabled={isBusy}
                          title="Supprimer l’image"
                          aria-label="Supprimer l’image"
                          className="absolute bottom-1 right-1 rounded-md bg-red-600/90 p-1.5 text-white shadow transition hover:bg-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>

                        {isProcessing ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                            <Loader2 className="h-5 w-5 animate-spin text-neutral-700" />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleUploadStoryImages} className="space-y-3">
                <input
                  ref={storyFileInputRef}
                  type="file"
                  name="images"
                  accept="image/*"
                  multiple
                  disabled={isBusy}
                  onChange={(e) => setSelectedStoryFiles(Array.from(e.target.files ?? []))}
                  className="block w-full rounded-xl border border-dashed border-neutral-300 bg-paper-base px-3 py-3 text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                />
                {selectedStoryFiles.length > 0 ? (
                  <p className="text-xs text-neutral-500">
                    {selectedStoryFiles.length} fichier{selectedStoryFiles.length > 1 ? "s" : ""} sélectionné{selectedStoryFiles.length > 1 ? "s" : ""}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={isBusy || selectedStoryFiles.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUploadingStory ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Ajouter les images d&apos;atelier
                </button>
              </form>
              </div>
            ) : null}
          </div>

          <aside className={`space-y-3 lg:block ${section === "photos" ? "" : "hidden"}`}>
            <div className="space-y-3 rounded-2xl border border-black/5 bg-paper-surface p-3 shadow-sm md:p-4">
              <div className="flex items-center justify-between">
                <p className={labelCls}>Images</p>
                <span className="rounded-full bg-[#f6efe5] px-2.5 py-1 text-xs font-medium text-neutral-600">
                  {imageCount}
                </span>
              </div>

              {imageCount === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-200 bg-paper-base py-10 text-center text-sm text-neutral-400">
                  Aucune image pour cette œuvre
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {sortedImages.map((image) => {
                    const isProcessing = processingImageId === image.id;
                    return (
                      <div
                        key={image.id}
                        className="group relative aspect-square overflow-hidden rounded-xl bg-paper-base"
                      >
                        <Image
                          src={image.image_url}
                          alt={image.alt_text || title || artwork.title}
                          fill
                          unoptimized
                          className="object-cover"
                          sizes="(max-width: 1024px) 33vw, 20vw"
                        />

                        {/* Cover badge */}
                        {image.is_cover ? (
                          <div className="absolute left-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-amber-400/95 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-900 shadow">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Cover
                          </div>
                        ) : null}

                        <div className="absolute inset-x-1 bottom-1 flex justify-between">
                          {!image.is_cover ? (
                            <button
                              type="button"
                              onClick={() => handleSetCover(image.id)}
                              disabled={isBusy}
                              title="Définir comme cover"
                              aria-label="Définir comme cover"
                              className="rounded-md bg-white/90 p-1.5 text-neutral-900 shadow transition hover:bg-white disabled:opacity-50"
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(image.id)}
                            disabled={isBusy}
                            title="Supprimer l’image"
                            aria-label="Supprimer l’image"
                            className="ml-auto rounded-md bg-red-600/90 p-1.5 text-white shadow transition hover:bg-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Processing spinner */}
                        {isProcessing ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                            <Loader2 className="h-5 w-5 animate-spin text-neutral-700" />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleUploadImages} className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  name="images"
                  accept="image/*"
                  multiple
                  disabled={isBusy}
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                  className="block w-full rounded-xl border border-dashed border-neutral-300 bg-paper-base px-3 py-3 text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                />
                {selectedFiles.length > 0 ? (
                  <p className="text-xs text-neutral-500">
                    {selectedFiles.length} fichier{selectedFiles.length > 1 ? "s" : ""} sélectionné{selectedFiles.length > 1 ? "s" : ""}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={isBusy || selectedFiles.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Ajouter les images
                </button>
              </form>

              {oldFormatCount > 0 ? (
                <button
                  type="button"
                  onClick={handleOptimizeImages}
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isOptimizing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Convertir en WebP ({oldFormatCount})
                </button>
              ) : null}
            </div>

            {/* "Voir chez moi" cut-out */}
            <ArtworkCutoutManager
              artworkId={artwork.id}
              title={artwork.title}
              cutoutUrl={artwork.cutout_url}
              dimensions={artwork.dimensions}
            />
          </aside>
        </div>
      </div>
    </main>
  );
}

// src/lib/assistant/artworks.ts
import { localizeArtwork } from "@/lib/artwork-i18n";
import { isSoldAvailability } from "@/lib/availability";
import type { Artwork } from "@/types/artwork";

export type AssistantArtwork = {
  slug: string;
  title: string;
  materials: string;
  story: string;
  videoUrl: string | null;
  price: string | null;
  status: "available" | "sold" | "unknown";
  etsyUrl: string | null;
  group: "lamp" | "wall" | "other";
  imageUrl: string | null;
};

function httpUrl(value?: string | null) {
  return value && /^https?:\/\//i.test(value) ? value : null;
}

function getStatus(availability?: string | null): AssistantArtwork["status"] {
  if (isSoldAvailability(availability)) return "sold";

  const normalized = availability?.toLowerCase().trim() ?? "";
  if (/indisponible|non disponible|unavailable/.test(normalized)) return "unknown";

  return /disponible|available/.test(normalized) ? "available" : "unknown";
}

// Categories are free text typed in the admin ("Lampe sculpturale",
// "Tableau murale", "Sculpture mural"…), hence the loose matching.
function getGroup(category?: string | null): AssistantArtwork["group"] {
  const normalized = category?.toLowerCase() ?? "";
  if (/lamp|lumin|lantern/.test(normalized)) return "lamp";
  if (/mural|tableau/.test(normalized)) return "wall";
  return "other";
}

export function toAssistantArtwork(
  artwork: Artwork,
  locale: string
): AssistantArtwork {
  const localized = localizeArtwork(artwork, locale);
  // Status and group are read from the French source fields, not translations.
  const status = getStatus(artwork.availability);

  return {
    slug: artwork.slug,
    title: localized.title,
    materials: localized.materials,
    story: localized.story_content,
    videoUrl: httpUrl(artwork.story_video_url),
    price: artwork.price,
    status,
    etsyUrl: status === "available" ? httpUrl(artwork.etsy_url) : null,
    group: getGroup(artwork.category),
    imageUrl: artwork.images[0]?.image_url ?? null,
  };
}

const MAX_SUGGESTIONS = 3;

function priceOf(artwork: AssistantArtwork) {
  const price = Number.parseFloat(artwork.price ?? "");
  return Number.isFinite(price) ? price : Number.POSITIVE_INFINITY;
}

function availableFirst(a: AssistantArtwork, b: AssistantArtwork) {
  return Number(b.status === "available") - Number(a.status === "available");
}

export function suggestArtworks(
  artworks: AssistantArtwork[],
  kind: "lamps" | "walls" | "gift" | "similar",
  slug?: string
): AssistantArtwork[] {
  const others = artworks.filter((artwork) => artwork.slug !== slug);

  if (kind === "gift") {
    return others
      .filter((artwork) => artwork.status === "available")
      .sort((a, b) => (priceOf(a) < priceOf(b) ? -1 : priceOf(a) > priceOf(b) ? 1 : 0))
      .slice(0, MAX_SUGGESTIONS);
  }

  const group =
    kind === "lamps"
      ? "lamp"
      : kind === "walls"
        ? "wall"
        : artworks.find((artwork) => artwork.slug === slug)?.group;

  return others
    .filter((artwork) => artwork.group === group)
    .sort(availableFirst)
    .slice(0, MAX_SUGGESTIONS);
}

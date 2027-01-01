// src/lib/assistant/artwork-facts.ts
// Server side only: it pulls in every prepared prompt, which the browser does
// not need.
import "server-only";

import { localizeArtwork } from "@/lib/artwork-i18n";
import type { AssistantArtwork } from "@/lib/assistant/artworks";
import { getRecreatePrompt } from "@/lib/assistant/recreate";
import { isSoldAvailability } from "@/lib/availability";
import type { Artwork } from "@/types/artwork";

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

const CREATION_TYPE = { lamp: "luminosa", wall: "mural", other: "objeto" } as const;

export function toAssistantArtwork(
  artwork: Artwork,
  locale: string
): AssistantArtwork {
  const localized = localizeArtwork(artwork, locale);
  // Status and group are read from the French source fields, not translations.
  const status = getStatus(artwork.availability);
  const group = getGroup(artwork.category);

  return {
    slug: artwork.slug,
    title: localized.title,
    materials: localized.materials,
    story: localized.story_content,
    videoUrl: httpUrl(artwork.story_video_url),
    price: artwork.price,
    status,
    etsyUrl: status === "available" ? httpUrl(artwork.etsy_url) : null,
    group,
    imageUrl: artwork.images[0]?.image_url ?? null,
    recreate: getRecreatePrompt(localized, CREATION_TYPE[group], locale),
  };
}

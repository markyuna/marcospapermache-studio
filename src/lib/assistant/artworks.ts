// src/lib/assistant/artworks.ts
// What the assistant knows about a sculpture (built by artwork-facts.ts on the
// server) and how it picks suggestions in the browser.
import type { RecreatePrompt } from "@/lib/assistant/recreate";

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
  /** Generator prompt for a piece like this one, and the /create query using it. */
  recreate: RecreatePrompt;
};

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

// src/lib/assistant/recreate.ts
// "Recreate it with AI": the prompt describing a sculpture and the /create query
// that fills the generator with it. Nothing is generated here: texts are
// prepared (src/data/artwork-prompts.ts) or built from the artwork's record.
import { ARTWORK_PROMPTS } from "@/data/artwork-prompts";
import {
  buildGeneratorQuery,
  MAX_PREFILL_PROMPT_LENGTH,
} from "@/data/quiz/generator-params";
import type { CreationType, PanelSize } from "@/data/quiz/generator";
import type { localizeArtwork } from "@/lib/artwork-i18n";

type LocalizedArtwork = ReturnType<typeof localizeArtwork>;

export type RecreatePrompt = { prompt: string; query: string };

const INTRO = {
  fr: "Sculpture artisanale en papier mâché",
  en: "Handcrafted papier-mâché sculpture",
  es: "Escultura artesanal de papel maché",
} as const;

/** Cuts at the end of a sentence, or of a word when the first one is too long. */
function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = cut.lastIndexOf(". ");
  return sentence > max / 3 ? cut.slice(0, sentence + 1) : cut.slice(0, cut.lastIndexOf(" "));
}

// "50 x 70 cm" → the closest of the three panel formats, by its largest side.
function closestSize(dimensions?: string | null): PanelSize | null {
  const sides = (dimensions?.match(/\d+(?:[.,]\d+)?/g) ?? []).map((side) =>
    Number(side.replace(",", "."))
  );
  if (sides.length === 0) return null;
  const largest = Math.max(...sides);
  return largest <= 55 ? "30x40" : largest <= 85 ? "50x70" : "70x100";
}

export function getRecreatePrompt(
  artwork: LocalizedArtwork,
  type: CreationType,
  locale: string
): RecreatePrompt {
  const lang = locale === "en" || locale === "es" ? locale : "fr";
  const prepared = Object.hasOwn(ARTWORK_PROMPTS, artwork.slug)
    ? ARTWORK_PROMPTS[artwork.slug]
    : undefined;

  if (prepared) {
    const prompt = prepared.prompt[lang];
    return { prompt, query: buildGeneratorQuery(prompt, prepared.config) };
  }

  // A sculpture added later: describe it with its own texts.
  const description = artwork.description.replace(/\s+/g, " ").trim();
  const prompt = truncate(
    [`${INTRO[lang]}.`, artwork.subtitle && `${artwork.subtitle}.`, description]
      .filter(Boolean)
      .join(" "),
    MAX_PREFILL_PROMPT_LENGTH
  );
  const params = new URLSearchParams({ prompt, type });
  const size = closestSize(artwork.dimensions);
  if (size && type !== "luminosa") params.set("size", size);

  return { prompt, query: params.toString() };
}

/**
 * Columns of `artworks` edited from the admin page, with the name shown to the
 * admin. The form sends only the ones that changed, and the API updates only
 * those: a page left open must not write old texts over newer ones.
 */
export const ARTWORK_FIELD_LABELS = {
  title: "Titre (FR)",
  title_en: "Titre (EN)",
  title_es: "Titre (ES)",
  slug: "Slug",
  category: "Catégorie (FR)",
  category_en: "Catégorie (EN)",
  category_es: "Catégorie (ES)",
  year: "Année",
  subtitle: "Sous-titre (FR)",
  subtitle_en: "Sous-titre (EN)",
  subtitle_es: "Sous-titre (ES)",
  description: "Description (FR)",
  description_en: "Description (EN)",
  description_es: "Description (ES)",
  dimensions: "Dimensions",
  price: "Prix",
  materials: "Matériaux (FR)",
  materials_en: "Matériaux (EN)",
  materials_es: "Matériaux (ES)",
  availability: "Disponibilité (FR)",
  availability_en: "Disponibilité (EN)",
  availability_es: "Disponibilité (ES)",
  etsy_url: "URL Etsy",
  is_featured: "Mise en avant",
  story_title: "Titre de l’atelier (FR)",
  story_title_en: "Titre de l’atelier (EN)",
  story_title_es: "Titre de l’atelier (ES)",
  story_content: "Histoire (FR)",
  story_content_en: "Histoire (EN)",
  story_content_es: "Histoire (ES)",
  story_video_url: "URL vidéo",
} as const;

export type ArtworkField = keyof typeof ARTWORK_FIELD_LABELS;

/** Values as the form holds them: always text, empty when there is none. */
export type ArtworkFieldValues = Record<ArtworkField, string>;

export const ARTWORK_FIELDS = Object.keys(
  ARTWORK_FIELD_LABELS
) as ArtworkField[];

/** The form's text for a stored value, so that both sides compare alike. */
export function toFieldText(field: ArtworkField, value: unknown): string {
  if (field === "is_featured") return String(value) === "true" ? "true" : "false";
  if (value === null || value === undefined) return "";
  return String(value).replace(/\r\n?/g, "\n").trim();
}

export function readArtworkFields(
  artwork: Record<ArtworkField, unknown>
): ArtworkFieldValues {
  return Object.fromEntries(
    ARTWORK_FIELDS.map((field) => [field, toFieldText(field, artwork[field])])
  ) as ArtworkFieldValues;
}

import { prisma } from "@/lib/prisma";
import ArtworkGallery from "@/components/admin/ArtworkGallery";

type ArtworkImage = {
  image_url: string;
  is_cover: boolean;
  position: number | null;
};

type Artwork = {
  id: number;
  title: string;
  slug: string;
  category: string | null;
  year: number | null;
  availability: string | null;
  price: string | null;
  is_featured: boolean | null;
  artwork_images: ArtworkImage[] | null;
};

type ArtworkRow = Omit<Artwork, "artwork_images"> & {
  img_url: string | null;
  img_is_cover: boolean | null;
  img_position: number | null;
};

async function getArtworks(): Promise<Artwork[]> {
  try {
    const rows = await prisma.$queryRawUnsafe<ArtworkRow[]>(`
      SELECT
        a.id, a.title, a.slug,
        a.category, a.year, a.availability, a.price, a.is_featured,
        ai.image_url AS img_url,
        ai.is_cover  AS img_is_cover,
        ai.position  AS img_position
      FROM artworks a
      LEFT JOIN artwork_images ai ON ai.artwork_id = a.id
      ORDER BY a.created_at DESC, ai.position ASC NULLS LAST
    `);

    const artworkMap = new Map<number, Artwork>();

    for (const row of rows) {
      if (!artworkMap.has(row.id)) {
        artworkMap.set(row.id, {
          id: row.id,
          title: row.title,
          slug: row.slug,
          category: row.category,
          year: row.year,
          availability: row.availability,
          price: row.price,
          is_featured: row.is_featured,
          artwork_images: [],
        });
      }

      if (row.img_url) {
        artworkMap.get(row.id)!.artwork_images!.push({
          image_url: row.img_url,
          is_cover: row.img_is_cover ?? false,
          position: row.img_position,
        });
      }
    }

    return Array.from(artworkMap.values());
  } catch (error) {
    console.error("Unexpected error loading artworks:", error);
    return [];
  }
}

export const dynamic = "force-dynamic";

export default async function AdminArtworksPage() {
  const artworks = await getArtworks();

  const items = artworks.map((artwork) => {
    const sortedImages = [...(artwork.artwork_images ?? [])].sort(
      (a, b) => (a.position ?? 9999) - (b.position ?? 9999)
    );
    const cover =
      sortedImages.find((img) => img.is_cover) ?? sortedImages[0] ?? null;

    return {
      id: artwork.id,
      title: artwork.title,
      slug: artwork.slug,
      category: artwork.category,
      year: artwork.year,
      price: artwork.price,
      isFeatured: Boolean(artwork.is_featured),
      coverUrl: cover?.image_url ?? null,
    };
  });

  return <ArtworkGallery artworks={items} />;
}

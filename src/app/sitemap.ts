import type { MetadataRoute } from "next";

import { getArtworks } from "@/lib/artworks";
import { siteConfig } from "@/lib/seo";

type RouteConfig = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

const staticRoutes: RouteConfig[] = [
  { path: "",                      changeFrequency: "weekly",  priority: 1.0  },
  { path: "/sculptures",           changeFrequency: "weekly",  priority: 0.9  },
  { path: "/creations-sur-mesure", changeFrequency: "monthly", priority: 0.85 },
  { path: "/artiste-papier-mache", changeFrequency: "monthly", priority: 0.8  },
  { path: "/commande",             changeFrequency: "monthly", priority: 0.75 },
  { path: "/about",                changeFrequency: "monthly", priority: 0.7  },
  { path: "/contact",              changeFrequency: "yearly",  priority: 0.6  },
  { path: "/create",               changeFrequency: "yearly",  priority: 0.5  },
  { path: "/quiz",                 changeFrequency: "monthly", priority: 0.5  },
  { path: "/expositions",         changeFrequency: "monthly", priority: 0.4  },
  { path: "/mentions-legales",              changeFrequency: "yearly",  priority: 0.2  },
  { path: "/politique-de-retour",           changeFrequency: "yearly",  priority: 0.2  },
  { path: "/politique-de-confidentialite",  changeFrequency: "yearly",  priority: 0.2  },
];

export const revalidate = 300;

type Locale = (typeof siteConfig.locales)[number];

function localizedUrl(locale: Locale, path: string) {
  return `${siteConfig.domain}/${locale}${path}`;
}

// hreflang annotations for one page, mirroring the <link rel="alternate">
// tags createMetadata() puts in each page's <head>.
function languageAlternates(path: string) {
  return {
    languages: {
      ...Object.fromEntries(
        siteConfig.locales.map((locale) => [locale, localizedUrl(locale, path)])
      ),
      "x-default": localizedUrl(siteConfig.defaultLocale as Locale, path),
    },
  };
}

function toDate(value?: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

// Pages whose content is the artwork list; their lastmod follows the latest
// artwork change. Other static pages carry no lastmod: stamping them with the
// time the sitemap was generated tells Google every page changes every five
// minutes, and Google then ignores lastmod for the whole site.
const ARTWORK_LISTING_PATHS = new Set(["", "/sculptures"]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let artworks;

  try {
    artworks = await getArtworks();
  } catch (error) {
    console.error(
      "[sitemap] Échec du chargement des œuvres depuis Supabase — sitemap non régénéré, l'ancienne version reste servie:",
      error
    );
    throw error;
  }

  const artworkEntries = artworks.map((artwork) => ({
    artwork,
    lastModified: toDate(artwork.updated_at) ?? toDate(artwork.created_at),
  }));

  const latestArtworkChange = artworkEntries.reduce<Date | undefined>(
    (latest, { lastModified }) =>
      lastModified && (!latest || lastModified > latest) ? lastModified : latest,
    undefined
  );

  const staticUrls: MetadataRoute.Sitemap = siteConfig.locales.flatMap((locale) =>
    staticRoutes.map(({ path, changeFrequency, priority }) => ({
      url: localizedUrl(locale, path),
      ...(ARTWORK_LISTING_PATHS.has(path) && latestArtworkChange
        ? { lastModified: latestArtworkChange }
        : {}),
      changeFrequency,
      priority,
      alternates: languageAlternates(path),
    }))
  );

  const artworkUrls: MetadataRoute.Sitemap = siteConfig.locales.flatMap((locale) =>
    artworkEntries.map(({ artwork, lastModified }) => {
      const path = `/sculptures/${artwork.slug}`;

      return {
        url: localizedUrl(locale, path),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "monthly" as const,
        priority: artwork.is_featured ? 0.85 : 0.75,
        alternates: languageAlternates(path),
      };
    })
  );

  return [...staticUrls, ...artworkUrls];
}

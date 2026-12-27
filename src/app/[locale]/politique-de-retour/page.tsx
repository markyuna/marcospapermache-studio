// src/app/[locale]/politique-de-retour/page.tsx

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Container } from "@/components/layout/container";
import JsonLd from "@/components/seo/JsonLd";
import { Link } from "@/i18n/navigation";
import { createMetadata, siteConfig } from "@/lib/seo";

type Props = {
  params: Promise<{
    locale: string;
  }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const t = await getTranslations({
    locale,
    namespace: "Legal.politiqueRetour.metadata",
  });

  return createMetadata({
    title: t("title"),
    description: t("description"),
    path: `/${locale}/politique-de-retour`,
    locale,
  });
}

export default async function PolitiqueDeRetourPage({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "Legal.politiqueRetour" });
  const tLastUpdated = await getTranslations({ locale, namespace: "Legal" });

  const pageUrl = `${siteConfig.domain}/${locale}/politique-de-retour`;

  const sections = t.raw("sections") as { heading: string; text: string }[];

  const lastUpdated = new Date().toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const legalPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    name: t("metadata.title"),
    description: t("metadata.description"),
    url: pageUrl,
    inLanguage: locale,
    isPartOf: {
      "@id": `${siteConfig.domain}/${locale}#website`,
    },
  };

  return (
    <>
      <JsonLd data={legalPageJsonLd} />

      <main className="relative overflow-hidden bg-[linear-gradient(to_bottom,var(--paper-surface)_0%,var(--paper-warm)_35%,var(--paper-base)_100%)] text-espresso">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,106,0,0.06),transparent_24%)]" />

        <section className="relative pb-24 pt-32 md:pb-32 md:pt-40">
          <Container>
            <div className="mx-auto max-w-3xl">
              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#8b6947] md:text-5xl">
                {t("title")}
              </h1>

              <div className="mt-12 space-y-10">
                {sections.map((section) => (
                  <section key={section.heading}>
                    <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#1b1713]">
                      {section.heading}
                    </h2>
                    <p className="mt-4 text-base leading-8 text-[#6c5d50]">
                      {section.text}
                    </p>
                  </section>
                ))}
              </div>

              <Link
                href="/contact"
                className="mt-10 inline-block text-[#a56b32] underline underline-offset-2 transition hover:text-[#8b5a29]"
              >
                {t("contact")}
              </Link>

              <p className="mt-14 border-t border-[#e1d3bf]/80 pt-6 text-sm text-[#9a8b7c]">
                {tLastUpdated("lastUpdated", { date: lastUpdated })}
              </p>
            </div>
          </Container>
        </section>
      </main>
    </>
  );
}

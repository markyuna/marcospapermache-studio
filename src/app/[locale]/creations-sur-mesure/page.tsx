// src/app/[locale]/creations-sur-mesure/page.tsx

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import CommandeForm from "@/components/forms/CommandeForm";
import { Container } from "@/components/layout/container";
import { SectionDivider } from "@/components/layout/SectionDivider";
import JsonLd from "@/components/seo/JsonLd";
import ApproachStatement from "@/components/sur-mesure/ApproachStatement";
import HeroBackdrop from "@/components/sur-mesure/HeroBackdrop";
import ProcessStory, {
  type ProcessStep,
} from "@/components/sur-mesure/ProcessStory";
import FadeIn from "@/components/ui/FadeIn";
import { GradientTitle } from "@/components/ui/GradientTitle";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCommandeDefaults } from "@/lib/commande-defaults";
import { createMetadata, getAbsoluteUrl, siteConfig } from "@/lib/seo";

type Props = {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{
    piece?: string;
    pieceTitle?: string;
  }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const t = await getTranslations({
    locale,
    namespace: "CustomCreationPage",
  });

  return createMetadata({
    title: t("hero.title"),
    description: t("hero.description"),
    path: `/${locale}/creations-sur-mesure`,
    locale,
    image: siteConfig.defaultOgImage,
  });
}

export default async function CustomCreationPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { piece, pieceTitle } = await searchParams;

  if (!routing.locales.includes(locale as "fr" | "en" | "es")) {
    notFound();
  }

  setRequestLocale(locale);

  const t = await getTranslations("CustomCreationPage");
  const steps = t.raw("steps") as ProcessStep[];
  const values = t.raw("values") as string[];
  const titleWords = t("hero.title").split(" ");
  const defaults = await getCommandeDefaults();

  const pageUrl = `${siteConfig.domain}/${locale}/creations-sur-mesure`;

  const customCreationPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    name: t("hero.title"),
    description: t("hero.description"),
    url: pageUrl,
    image: getAbsoluteUrl(siteConfig.defaultOgImage),
    inLanguage: locale,
    isPartOf: {
      "@id": `${siteConfig.domain}/${locale}#website`,
    },
    about: {
      "@id": `${pageUrl}#custom-sculpture-service`,
    },
  };

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${pageUrl}#custom-sculpture-service`,
    name: t("seo.serviceName"),
    description: t("seo.serviceDescription"),
    serviceType: t("seo.serviceType"),
    provider: {
      "@type": "Person",
      "@id": `${siteConfig.domain}/${locale}#artist`,
      name: siteConfig.creator,
      url: siteConfig.domain,
      sameAs: [siteConfig.instagram],
    },
    areaServed: {
      "@type": "Country",
      name: "France",
    },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: pageUrl,
      availableLanguage: ["fr", "en", "es"],
    },
    url: pageUrl,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: siteConfig.name,
        item: `${siteConfig.domain}/${locale}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("hero.eyebrow"),
        item: pageUrl,
      },
    ],
  };

  return (
    <>
      <JsonLd data={customCreationPageJsonLd} />
      <JsonLd data={serviceJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* overflow-x-clip (not hidden): the process picture is sticky */}
      <div className="relative overflow-x-clip bg-paper-base text-espresso">
        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section className="relative flex min-h-[calc(100svh-5rem)] items-end overflow-hidden bg-espresso-deep">
          <HeroBackdrop videoTitle={t("hero.videoTitle")} />
          <SectionDivider position="bottom" />

          <Container className="relative z-10 pb-16 pt-40 md:pb-24">
            <h1 className="max-w-5xl text-5xl font-semibold leading-[1.02] tracking-[-0.045em] text-white md:text-7xl lg:text-8xl">
              {titleWords.map((word, index) => (
                <span key={`${word}-${index}`}>
                  {/* Padding keeps accents and descenders inside the mask */}
                  <span className="-my-[0.15em] inline-block overflow-hidden py-[0.15em] pr-[0.05em] align-bottom">
                    <span
                      className="word-rise"
                      style={{ animationDelay: `${150 + index * 80}ms` }}
                    >
                      {word}
                    </span>
                  </span>{" "}
                </span>
              ))}
            </h1>

            <div
              className="rise-in mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
              style={{ animationDelay: "800ms" }}
            >
              <p className="max-w-md text-lg leading-8 text-white/80">
                {t("hero.description")}
              </p>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <a
                  href="#projet"
                  data-analytics="sur_mesure_hero"
                  className="btn-gold-shimmer group inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {t("hero.primaryCta")}
                  <ArrowDown
                    className="h-4 w-4 transition duration-300 group-hover:translate-y-1"
                    aria-hidden="true"
                  />
                </a>

                <Link
                  href="/sculptures"
                  className="group inline-flex items-center gap-2 py-2 text-sm font-semibold text-white underline decoration-white/30 underline-offset-8 transition hover:decoration-white"
                >
                  {t("hero.secondaryCta")}
                  <ArrowRight
                    className="h-4 w-4 transition duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* ── PROCESS ──────────────────────────────────────────────── */}
        <section className="py-24 md:py-36">
          <Container>
            <FadeIn>
              <h2 className="mb-16 max-w-3xl text-4xl font-semibold tracking-[-0.045em] text-[#181512] md:mb-24 md:text-6xl">
                <GradientTitle text={t("process.title")} />
              </h2>
            </FadeIn>

            <ProcessStory steps={steps} />
          </Container>
        </section>

        {/* ── APPROACH ─────────────────────────────────────────────── */}
        <section className="pb-28 pt-8 md:pb-44 md:pt-12">
          <Container>
            <ApproachStatement text={t("approach.title")} values={values} />
          </Container>
        </section>

        {/* ── FORM ─────────────────────────────────────────────────── */}
        <section
          id="projet"
          className="relative scroll-mt-20 bg-espresso-deep py-24 md:py-36"
        >
          <SectionDivider position="top" />

          <Container>
            <div className="grid gap-14 lg:grid-cols-[0.8fr_1fr] lg:gap-20">
              <div className="self-start lg:sticky lg:top-32">
                <FadeIn>
                  <h2 className="text-4xl font-semibold tracking-[-0.045em] text-white md:text-6xl">
                    <GradientTitle text={t("contact.title")} variant="dark" />
                  </h2>
                  <p className="mt-6 max-w-md text-lg leading-8 text-white/70">
                    {t("contact.description")}
                  </p>
                  <p className="mt-8 text-sm text-[#e0a877]">
                    {t("contact.note")}
                  </p>
                </FadeIn>
              </div>

              <CommandeForm
                dark
                {...defaults}
                referencePieceSlug={piece}
                referencePieceTitle={pieceTitle}
              />
            </div>
          </Container>
        </section>
      </div>
    </>
  );
}

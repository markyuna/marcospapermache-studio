// src/components/assistant/AssistantWidget.tsx
// Studio helper: a scripted guide in the corner of every public page. It greets
// the visitor, comments on the page or sculpture being viewed and answers with
// prepared texts only (no AI, nothing typed, nothing sent to a third party).
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MessageCircle, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import AssistantMessageView from "@/components/assistant/AssistantMessageView";
import { usePathname } from "@/i18n/navigation";
import { track } from "@/lib/analytics/track";
import type { AssistantArtwork } from "@/lib/assistant/artworks";
import {
  getChoices,
  getPageContext,
  getTeaser,
  pageKey,
  type ChoiceNode,
} from "@/lib/assistant/flow";
import {
  choose,
  closeAssistant,
  getServerSnapshot,
  getSnapshot,
  markTeased,
  muteAssistant,
  openAssistant,
  subscribe,
  visitPage,
} from "@/lib/assistant/store";

const TEASER_DELAY_MS = 4000;
const TEASER_VISIBLE_MS = 12000;

type Catalog = { locale: string; artworks: AssistantArtwork[] | "error" };

function useCatalog(enabled: boolean, locale: string) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const ready = catalog?.locale === locale;

  useEffect(() => {
    if (!enabled || ready) return;
    const controller = new AbortController();

    fetch(`/api/assistant/artworks?locale=${locale}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((artworks: AssistantArtwork[]) => setCatalog({ locale, artworks }))
      .catch(() => {
        if (!controller.signal.aborted) setCatalog({ locale, artworks: "error" });
      });

    return () => controller.abort();
  }, [enabled, ready, locale]);

  return ready ? catalog.artworks : "loading";
}

export default function AssistantWidget() {
  const t = useTranslations("Assistant");
  const locale = useLocale();
  const pathname = usePathname();
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const page = getPageContext(pathname);
  const key = page ? pageKey(page) : null;
  const teaser = page ? getTeaser(page.node) : null;

  const [visibleTeaser, setVisibleTeaser] = useState<string | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const open = state?.open ?? false;
  const messages = state?.messages ?? [];
  const last = messages.at(-1);
  const lastId = last?.id;
  const artworks = useCatalog(open, locale);

  // Follow the visitor from page to page while the panel is open.
  useEffect(() => {
    if (open) visitPage(getPageContext(pathname));
  }, [open, pathname]);

  // While closed, say one short line per page, then step back.
  const shouldTease =
    state !== null &&
    !open &&
    !state.muted &&
    teaser !== null &&
    key !== null &&
    !state.teased.includes(key);

  useEffect(() => {
    if (!shouldTease || !key) return;
    const timer = window.setTimeout(() => {
      setVisibleTeaser(key);
      markTeased(key);
    }, TEASER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [shouldTease, key]);

  useEffect(() => {
    if (!visibleTeaser) return;
    const timer = window.setTimeout(() => setVisibleTeaser(null), TEASER_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [visibleTeaser]);

  // Bring the start of the newest exchange into view.
  useEffect(() => {
    const log = logRef.current;
    if (!open || !log) return;
    const bubbles = log.querySelectorAll<HTMLElement>("[data-message]");
    const newest = bubbles[bubbles.length - 1];
    const question = bubbles[bubbles.length - 2];
    const target = question?.dataset.message === "user" ? question : newest;
    if (target) log.scrollTop = target.offsetTop - 16;
  }, [open, lastId]);

  if (!state) return null;

  const handleOpen = (source: "button" | "teaser") => {
    track("assistant_opened", { source, page: page?.node ?? "other" });
    setVisibleTeaser(null);
    openAssistant(page);
    window.requestAnimationFrame(() => closeRef.current?.focus());
  };

  const handleClose = () => {
    closeAssistant();
    window.requestAnimationFrame(() => launcherRef.current?.focus());
  };

  const handleChoice = (choice: ChoiceNode, slug?: string) => {
    track("assistant_choice", { choice, ...(slug ? { slug } : {}) });
    choose(choice, slug);
    // The pressed button is replaced: keep keyboard focus inside the panel.
    logRef.current?.focus({ preventScroll: true });
  };

  // On phones the panel covers the page the visitor just asked to see.
  const handleNavigate = () => {
    if (window.matchMedia("(max-width: 639px)").matches) closeAssistant();
  };

  const lastArtwork = Array.isArray(artworks)
    ? artworks.find((artwork) => artwork.slug === last?.slug)
    : undefined;
  const choices = last
    ? getChoices(last.node, last.slug).filter(
        // Without its own story, "making" already gave the shared technique.
        (choice) =>
          !(last.node === "making" && choice === "technique" && !lastArtwork?.story)
      )
    : [];

  if (!open) {
    return (
      <div className="pointer-events-none fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3 print:hidden sm:bottom-6 sm:right-6">
        {visibleTeaser && visibleTeaser === key && teaser ? (
          <div className="rise-in pointer-events-auto flex max-w-[280px] items-start rounded-2xl rounded-br-md border border-black/[0.06] bg-white text-espresso shadow-[0_16px_40px_rgba(43,38,32,0.16)]">
            <button
              type="button"
              onClick={() => handleOpen("teaser")}
              className="py-3 pl-4 text-left"
            >
              {/* Sized on a span: globals.css resets the font of every button. */}
              <span className="block text-sm leading-5">{t(`teasers.${teaser}`)}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                track("assistant_dismissed", { page: teaser });
                setVisibleTeaser(null);
                muteAssistant();
              }}
              aria-label={t("dismiss")}
              className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-500 hover:text-espresso"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <button
          ref={launcherRef}
          type="button"
          onClick={() => handleOpen("button")}
          aria-label={t("open")}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-espresso text-paper-glow shadow-[0_14px_34px_rgba(43,38,32,0.3)] transition-colors hover:bg-[#8b5a2b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section
      role="dialog"
      aria-label={t("name")}
      onKeyDown={(event) => {
        if (event.key === "Escape") handleClose();
      }}
      className="fixed bottom-4 right-4 z-40 flex h-[min(580px,calc(100dvh-6.5rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-black/[0.08] bg-paper-glow text-espresso shadow-[0_24px_70px_rgba(43,38,32,0.25)] print:hidden sm:bottom-6 sm:right-6"
    >
      <header className="flex items-center justify-between gap-3 bg-espresso py-2.5 pl-5 pr-2 text-paper-glow">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">{t("name")}</p>
          <p className="text-xs text-paper-warm">{t("subtitle")}</p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={handleClose}
          aria-label={t("close")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div
        ref={logRef}
        role="log"
        tabIndex={-1}
        aria-label={t("conversation")}
        className="relative flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 outline-none"
      >
        {messages.map((message) => (
          <AssistantMessageView
            key={message.id}
            message={message}
            artworks={artworks}
            onNavigate={handleNavigate}
          />
        ))}
      </div>

      {last ? (
        <div className="flex flex-wrap gap-2 border-t border-black/[0.06] bg-white/70 px-4 py-3">
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => handleChoice(choice, last.slug)}
              className="min-h-10 rounded-full border border-brand-gold/40 bg-white px-3.5 py-1.5 text-left text-[#7a451c] transition-colors hover:border-brand-gold hover:bg-paper-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-gold"
            >
              <span className="block text-[13px] font-medium leading-5">
                {t(`choices.${choice}`)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

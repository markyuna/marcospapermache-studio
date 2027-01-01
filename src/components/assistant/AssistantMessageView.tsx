// src/components/assistant/AssistantMessageView.tsx
"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import RecreatePromptCard from "@/components/assistant/RecreatePromptCard";
import { LINK_CLASS } from "@/components/assistant/styles";
import { Link, usePathname } from "@/i18n/navigation";
import {
  suggestArtworks,
  type AssistantArtwork,
} from "@/lib/assistant/artworks";
import type { AssistantNode } from "@/lib/assistant/flow";
import type { AssistantMessage } from "@/lib/assistant/store";

type Props = {
  message: AssistantMessage;
  artworks: AssistantArtwork[] | "loading" | "error";
  onNavigate: () => void;
};

type InternalLink = { href: string; label: "gallery" | "custom" | "create" | "quiz" | "contact" };

const LINKS: Partial<Record<AssistantNode, InternalLink[]>> = {
  custom: [
    { href: "/creations-sur-mesure", label: "custom" },
    { href: "/create", label: "create" },
  ],
  customPage: [{ href: "/create", label: "create" }],
  gift: [{ href: "/sculptures", label: "gallery" }],
  lamps: [{ href: "/sculptures", label: "gallery" }],
  walls: [{ href: "/sculptures", label: "gallery" }],
  looking: [{ href: "/quiz", label: "quiz" }],
  contact: [{ href: "/contact", label: "contact" }],
};

const SUGGESTIONS = ["lamps", "walls", "gift", "similar"] as const;
type SuggestionNode = (typeof SUGGESTIONS)[number];

function isSuggestion(node: AssistantNode): node is SuggestionNode {
  return SUGGESTIONS.some((suggestion) => suggestion === node);
}

function Paragraphs({ text }: { text: string }) {
  return text
    .split(/\n+/)
    .filter((paragraph) => paragraph.trim())
    .map((paragraph, index) => <p key={index}>{paragraph}</p>);
}

export default function AssistantMessageView({ message, artworks, onNavigate }: Props) {
  const t = useTranslations("Assistant");
  const pathname = usePathname();
  const { node, slug } = message;

  if (message.from === "user") {
    return (
      <div data-message="user" className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-paper-warm/90 px-3.5 py-2 text-[13px] leading-5">
          {t(`choices.${node as "making"}`)}
        </p>
      </div>
    );
  }

  const needsCatalog =
    isSuggestion(node) ||
    node === "piece" ||
    node === "making" ||
    node === "availability" ||
    node === "recreate";
  const piece = Array.isArray(artworks)
    ? artworks.find((artwork) => artwork.slug === slug)
    : undefined;

  let body: ReactNode;
  let links = LINKS[node] ?? [];

  if (needsCatalog && artworks === "loading") {
    body = <p className="text-neutral-700">{t("loading")}</p>;
    links = [];
  } else if (needsCatalog && artworks === "error") {
    body = <p>{t("unavailable")}</p>;
    links = [{ href: "/contact", label: "contact" }];
  } else if (Array.isArray(artworks) && isSuggestion(node)) {
    const suggestions = suggestArtworks(artworks, node, slug);
    body = suggestions.length ? (
      <>
        <p>{t(`messages.${node}`)}</p>
        <ul className="space-y-2">
          {suggestions.map((artwork) => (
            <li key={artwork.slug}>
              <Link
                href={`/sculptures/${artwork.slug}`}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-xl border border-black/[0.07] bg-white/60 p-1.5 transition-colors hover:border-brand-gold"
              >
                {artwork.imageUrl ? (
                  <Image
                    src={artwork.imageUrl}
                    alt=""
                    width={48}
                    height={48}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                ) : null}
                <span className="min-w-0">
                  <span className="block font-medium">{artwork.title}</span>
                  <span className="block text-xs text-neutral-700">
                    {artwork.status === "available" && artwork.price
                      ? t("status.availableAt", { price: artwork.price })
                      : t(`status.${artwork.status}`)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    ) : (
      <p>{t("noSuggestions")}</p>
    );
  } else if (
    node === "piece" ||
    node === "making" ||
    node === "availability" ||
    node === "recreate"
  ) {
    if (!piece) {
      body = <p>{t("pieceNotFound")}</p>;
      links = [{ href: "/sculptures", label: "gallery" }];
    } else if (node === "piece") {
      body = (
        <>
          <p>{t("messages.piece", { title: piece.title })}</p>
          {piece.materials ? (
            <p>{t("messages.pieceMaterials", { materials: piece.materials })}</p>
          ) : null}
          <p>{t("messages.pieceQuestion")}</p>
        </>
      );
    } else if (node === "recreate") {
      body = <RecreatePromptCard piece={piece} onNavigate={onNavigate} />;
    } else if (node === "making") {
      body = (
        <>
          {piece.story ? (
            <Paragraphs text={piece.story} />
          ) : (
            <>
              <p>{t("messages.makingNoStory", { title: piece.title })}</p>
              <Paragraphs text={t("messages.technique")} />
            </>
          )}
          {piece.videoUrl ? (
            <a href={piece.videoUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {t("links.video")}
            </a>
          ) : null}
        </>
      );
    } else {
      body = (
        <>
          <p>
            {piece.status === "available" && piece.price
              ? t("messages.availableAt", { title: piece.title, price: piece.price })
              : t(`messages.${piece.status}`, { title: piece.title })}
          </p>
          {piece.etsyUrl ? (
            <a href={piece.etsyUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {t("links.etsy")}
            </a>
          ) : null}
        </>
      );
      if (piece.status === "unknown") links = [{ href: "/contact", label: "contact" }];
    }
  } else {
    body = <Paragraphs text={t(`messages.${node as "welcome"}`)} />;
  }

  // Asking for a custom piece from a sculpture carries it into the form,
  // like the button of the sculpture page.
  const withPiece = (href: string) =>
    href === "/creations-sur-mesure" && piece
      ? `${href}?piece=${encodeURIComponent(piece.slug)}&pieceTitle=${encodeURIComponent(piece.title)}`
      : href;
  const otherPages = links.filter(({ href }) => href !== pathname);

  return (
    <div data-message="bot" className="flex justify-start">
      <div className="w-fit max-w-[92%] space-y-2 break-words rounded-2xl rounded-bl-md bg-white/85 px-3.5 py-2.5 text-[13px] leading-5">
        {body}
        {otherPages.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {otherPages.map(({ href, label }) => (
              <Link key={href} href={withPiece(href)} onClick={onNavigate} className={LINK_CLASS}>
                {t(`links.${label}`)}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

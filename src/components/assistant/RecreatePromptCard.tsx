// src/components/assistant/RecreatePromptCard.tsx
// The prompt describing the current sculpture, to copy or to open in the AI
// experience with the form already filled. Generating stays the visitor's call.
"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";

import { LINK_CLASS } from "@/components/assistant/styles";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics/track";
import type { AssistantArtwork } from "@/lib/assistant/artworks";
import { FREE_GENERATION_LIMIT } from "@/lib/generation-limits";

type Props = { piece: AssistantArtwork; onNavigate: () => void };

export default function RecreatePromptCard({ piece, onNavigate }: Props) {
  const t = useTranslations("Assistant.recreate");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(piece.recreate.prompt);
      setCopied(true);
      track("assistant_prompt_used", { action: "copy", slug: piece.slug });
    } catch {
      // Clipboard refused: the text stays selectable.
    }
  };

  return (
    <>
      <p>{t("intro", { title: piece.title })}</p>
      <blockquote className="select-text rounded-xl border border-brand-gold/40 bg-white/60 px-3 py-2 text-neutral-800">
        {piece.recreate.prompt}
      </blockquote>
      <p>{t("note", { count: FREE_GENERATION_LIMIT })}</p>
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/create?${piece.recreate.query}`}
          onClick={() => {
            track("assistant_prompt_used", { action: "open", slug: piece.slug });
            onNavigate();
          }}
          className={LINK_CLASS}
        >
          {t("open")}
        </Link>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-espresso/40 px-3 py-1 transition-colors hover:bg-paper-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-gold"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="text-[13px] font-medium leading-5" aria-live="polite">
            {copied ? t("copied") : t("copy")}
          </span>
        </button>
      </div>
    </>
  );
}

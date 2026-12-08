"use client";

// src/components/sculptures/room-preview/RoomPreviewButton.tsx
// Entry point of "Voir chez moi" on a sculpture page. The editor is loaded
// only when the dialog opens, so it adds nothing to the page's first load.

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Loader2, Sofa, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { track } from "@/lib/analytics/track";

const RoomPreviewEditor = dynamic(() => import("./RoomPreviewEditor"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-white/50" />
    </div>
  ),
});

type Props = {
  cutoutUrl: string;
  title: string;
  slug: string;
  dimensions: string | null;
  caption: string;
};

export default function RoomPreviewButton(props: Props) {
  const t = useTranslations("RoomPreview");
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) track("room_preview_opened", { piece: props.slug });
      }}
    >
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          className="group flex w-full items-center gap-4 rounded-[20px] border border-[#eadcc8] bg-white/80 px-4 py-3.5 text-left shadow-[0_8px_28px_rgba(0,0,0,0.05)] backdrop-blur-sm transition hover:border-[#d07a2d]/50 hover:bg-white"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f3ece2] text-[#d07a2d] transition group-hover:bg-[#d07a2d] group-hover:text-white">
            <Sofa className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#181512]">{t("button")}</span>
            <span className="mt-0.5 block text-xs leading-5 text-neutral-500">{t("buttonHint")}</span>
          </span>
        </button>
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col bg-neutral-950 text-white outline-none"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 md:px-6">
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="truncate text-sm font-semibold md:text-base">
                {t("title", { title: props.title })}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="truncate text-xs text-white/55">
                {t("subtitle")}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              aria-label={t("actions.close")}
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          {open ? <RoomPreviewEditor {...props} /> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

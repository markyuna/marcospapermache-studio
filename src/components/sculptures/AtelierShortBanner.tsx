// src/components/sculptures/AtelierShortBanner.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

type Props = {
  videoId: string;
  title: string;
};

/**
 * Banner for a vertical video (YouTube Short), looping without controls. On
 * mobile the video is cropped to 4:5 with the title over it; on wider screens
 * they sit side by side.
 */
export default function AtelierShortBanner({ videoId, title }: Props) {
  const t = useTranslations("SculptureDetailPage.atelier");

  const frameRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [autoplay, setAutoplay] = useState(true);

  // The player is only loaded once the visitor gets close to it.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        // With reduced motion, nothing moves until the visitor presses play.
        const animate = !window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches;
        const params = new URLSearchParams({
          autoplay: animate ? "1" : "0",
          controls: animate ? "0" : "1",
          mute: "1",
          loop: "1",
          playlist: videoId,
          playsinline: "1",
          rel: "0",
          disablekb: "1",
          enablejsapi: "1",
        });

        setAutoplay(animate);
        setSrc(`${PLAYER_ORIGIN}/embed/${videoId}?${params.toString()}`);
      },
      { rootMargin: "300px 0px" }
    );
    observer.observe(frame);

    return () => observer.disconnect();
  }, [videoId]);

  // The player reports its state once we tell it we are listening.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (
        event.origin !== PLAYER_ORIGIN ||
        event.source !== playerRef.current?.contentWindow
      ) {
        return;
      }

      try {
        const { info } = JSON.parse(event.data);
        if (info?.playerState === 1) setHasStarted(true);
      } catch {
        // Not a player message.
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  function listenToPlayer() {
    playerRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: videoId, channel: "widget" }),
      PLAYER_ORIGIN
    );
  }

  // Until the video runs it stays tappable: some phones (iOS in low power mode)
  // block autoplay. Once it runs, taps can no longer bring up player controls.
  const isLocked = autoplay && hasStarted;

  return (
    <div className="mb-10 w-full bg-espresso-deep">
      <div className="relative mx-auto max-w-[1200px] md:grid md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:items-center md:gap-14 md:px-6 md:py-14">
        <div
          ref={frameRef}
          className="relative aspect-[4/5] max-h-[60svh] w-full overflow-hidden md:aspect-[9/16] md:max-h-none md:rounded-[24px]"
        >
          {src ? (
            <iframe
              ref={playerRef}
              src={src}
              title={title || t("videoTitle")}
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={isLocked ? -1 : 0}
              onLoad={listenToPlayer}
              // Kept at 9:16 and centred, so a shorter box crops instead of
              // adding black bars.
              className={`absolute left-0 top-1/2 aspect-[9/16] w-full -translate-y-1/2 border-0 ${
                isLocked ? "pointer-events-none" : ""
              }`}
            />
          ) : null}

        </div>

        {title ? (
          <h2 className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-8 pt-16 text-2xl font-medium tracking-[-0.04em] text-white md:static md:bg-none md:p-0 md:text-5xl">
            {title}
          </h2>
        ) : null}
      </div>
    </div>
  );
}

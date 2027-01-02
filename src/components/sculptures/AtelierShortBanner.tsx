// src/components/sculptures/AtelierShortBanner.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const PLAYER_ORIGIN = "https://www.youtube.com";

type Props = {
  videoId: string;
  title: string;
};

/**
 * Small card for a vertical video (YouTube Short), looping without controls.
 * The player keeps its usual 16:9 shape, where a vertical video sits in the
 * middle between two black bars. It is sized so that the video is as wide as the
 * card: the bars, and the channel name and logo YouTube draws in the corners,
 * are clipped away. (A tall, narrow player stayed black.)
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
    <div className="mx-auto mb-10 flex max-w-[1200px] flex-col items-center px-4 md:px-6">
      {title ? (
        <h2 className="mb-6 text-center text-2xl font-medium tracking-[-0.04em] text-[#181512] md:text-3xl">
          {title}
        </h2>
      ) : null}

      <div
        ref={frameRef}
        className="relative aspect-[3/4] w-[220px] overflow-hidden rounded-[20px] bg-espresso-deep shadow-[0_12px_32px_rgba(0,0,0,0.12)] md:w-[280px]"
      >
        {src ? (
          <iframe
            ref={playerRef}
            src={src}
            title={title || t("videoTitle")}
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex={isLocked ? -1 : 0}
            onLoad={listenToPlayer}
            className={`absolute left-1/2 top-1/2 aspect-video w-[318%] max-w-none -translate-x-1/2 -translate-y-1/2 border-0 ${
              isLocked ? "pointer-events-none" : ""
            }`}
          />
        ) : null}
      </div>
    </div>
  );
}

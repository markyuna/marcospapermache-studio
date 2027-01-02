// src/components/sculptures/AtelierShortPlayer.tsx

"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const PLAYER_ORIGIN = "https://www.youtube.com";
/** YouTube shows its buttons for about three seconds when a video starts. */
const CONTROLS_FADE_MS = 3500;
/** Without news from the player, uncover it: its play button may be needed. */
const POSTER_TIMEOUT_MS = 6000;

type Props = {
  videoId: string;
  title: string;
  /** Picture shown while the video starts. */
  posterUrl?: string | null;
};

/**
 * Vertical video (YouTube Short), looping without controls.
 * The player keeps its usual 16:9 shape, where a vertical video sits in the
 * middle between two black bars. It is sized so that the video is as wide as the
 * frame: the bars, and the channel name and logo YouTube draws in the corners,
 * are clipped away. (A tall, narrow player stayed black.)
 */
export default function AtelierShortPlayer({
  videoId,
  title,
  posterUrl,
}: Props) {
  const t = useTranslations("SculptureDetailPage.atelier");

  const frameRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [isPosterDone, setIsPosterDone] = useState(false);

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

  useEffect(() => {
    if (!src) return;
    const timer = window.setTimeout(
      () => setIsPosterDone(true),
      hasStarted ? CONTROLS_FADE_MS : POSTER_TIMEOUT_MS
    );
    return () => window.clearTimeout(timer);
  }, [src, hasStarted]);

  function listenToPlayer() {
    playerRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: videoId, channel: "widget" }),
      PLAYER_ORIGIN
    );
  }

  // Until the video runs it stays tappable: some phones (iOS in low power mode)
  // block autoplay. Once it runs, taps can no longer bring up player controls.
  const isLocked = autoplay && hasStarted;
  const showPoster = autoplay && !isPosterDone;

  return (
    <div
      ref={frameRef}
      className="relative aspect-[9/16] w-full overflow-hidden rounded-[28px] bg-espresso-deep"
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

      {posterUrl ? (
        <Image
          src={posterUrl}
          alt=""
          fill
          unoptimized
          sizes="280px"
          className={`pointer-events-none object-cover transition-opacity duration-1000 ${
            showPoster ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : null}
    </div>
  );
}

// src/components/sculptures/AtelierShortBanner.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play } from "lucide-react";

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

type Props = {
  videoId: string;
  title: string;
};

/**
 * Full-width banner for a vertical video (YouTube Short). On mobile the video
 * fills the width with the title over it; on wider screens they sit side by side.
 */
export default function AtelierShortBanner({ videoId, title }: Props) {
  const t = useTranslations("SculptureDetailPage.atelier");

  const frameRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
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

  function togglePlayback() {
    playerRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        event: "command",
        func: isPlaying ? "pauseVideo" : "playVideo",
        args: [],
      }),
      PLAYER_ORIGIN
    );
    setIsPlaying(!isPlaying);
  }

  return (
    <div className="mb-10 w-full bg-espresso-deep">
      <div className="relative mx-auto max-w-[1200px] md:grid md:grid-cols-[minmax(0,360px)_minmax(0,1fr)] md:items-center md:gap-14 md:px-6 md:py-14">
        <div
          ref={frameRef}
          className="relative aspect-[9/16] max-h-[85svh] w-full overflow-hidden md:max-h-none md:rounded-[24px]"
        >
          {src ? (
            <iframe
              ref={playerRef}
              src={src}
              title={title || t("videoTitle")}
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={autoplay ? -1 : 0}
              // Kept at 9:16 and centred, so a shorter box crops instead of
              // adding black bars.
              className={`absolute left-0 top-1/2 aspect-[9/16] w-full -translate-y-1/2 border-0 ${
                autoplay ? "pointer-events-none" : ""
              }`}
            />
          ) : null}

          {src && autoplay ? (
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={isPlaying ? t("pauseVideo") : t("playVideo")}
              title={isPlaying ? t("pauseVideo") : t("playVideo")}
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" fill="currentColor" strokeWidth={0} />
              ) : (
                <Play className="ml-0.5 h-4 w-4" fill="currentColor" strokeWidth={0} />
              )}
            </button>
          ) : null}
        </div>

        {title ? (
          <h2 className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-8 pt-24 text-3xl font-medium tracking-[-0.04em] text-white md:static md:bg-none md:p-0 md:text-5xl">
            {title}
          </h2>
        ) : null}
      </div>
    </div>
  );
}

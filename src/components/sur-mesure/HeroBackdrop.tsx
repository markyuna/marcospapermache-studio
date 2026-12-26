"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const VIDEO_ID = "VWDOuIVu2zk";
const VIDEO_SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&playsinline=1&rel=0&controls=0&loop=1&playlist=${VIDEO_ID}&disablekb=1`;

/**
 * Still image first (fast, always there), then the studio video fades in over
 * it. With reduced motion the video is never loaded.
 */
export default function HeroBackdrop({ videoTitle }: { videoTitle: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [showVideo, setShowVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Let the page settle before loading the player.
    const timer = window.setTimeout(() => setShowVideo(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0"
        style={reduceMotion ? undefined : { scale, y }}
      >
        <Image
          src="/process/cat-ribbon.webp"
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover"
        />
        {showVideo ? (
          <iframe
            src={VIDEO_SRC}
            allow="autoplay"
            title={videoTitle}
            tabIndex={-1}
            // The short delay hides the player's own title and spinner.
            onLoad={() => window.setTimeout(() => setVideoReady(true), 1800)}
            className={`absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-full min-w-[177.77vh] -translate-x-1/2 -translate-y-1/2 scale-105 transition-opacity duration-[1500ms] ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : null}
      </motion.div>

      <div className="absolute inset-0 bg-black/50" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-espresso-deep to-transparent" />
    </div>
  );
}

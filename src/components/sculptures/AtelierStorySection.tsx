// src/components/sculptures/AtelierStorySection.tsx

import AtelierCarousel from "@/components/sculptures/AtelierCarousel";
import AtelierShortPlayer from "@/components/sculptures/AtelierShortPlayer";
import { GradientTitle } from "@/components/ui/GradientTitle";
import type { ArtworkStoryImage } from "@/types/artwork";

type Props = {
  artworkTitle: string;
  storyTitle: string;
  storyContent: string;
  storyVideoUrl: string | null;
  storyImages?: ArtworkStoryImage[] | null;
};

function getEmbedUrl(url: string): { url: string; isYoutube: boolean } | null {
  const youtubeMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([^&\s?\/]+)/
  );
  if (youtubeMatch) {
    const videoId = youtubeMatch[1];
    const params = new URLSearchParams({
      autoplay: "1",
      loop: "1",
      playlist: videoId,
      controls: "0",
      mute: "1",
      modestbranding: "1",
      rel: "0",
      showinfo: "0",
      iv_load_policy: "3",
      disablekb: "1",
    });
    return {
      url: `https://www.youtube.com/embed/${videoId}?${params.toString()}`,
      isYoutube: true,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return {
      url: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      isYoutube: false,
    };
  }

  return null;
}

/** Shorts are vertical, so they get their own player. */
function getShortId(url: string): string | null {
  return url.match(/youtube\.com\/shorts\/([\w-]+)/)?.[1] ?? null;
}

export default function AtelierStorySection({
  artworkTitle,
  storyTitle,
  storyContent,
  storyVideoUrl,
  storyImages,
}: Props) {
  const images = storyImages ?? [];
  const shortId = storyVideoUrl ? getShortId(storyVideoUrl) : null;
  // A Short has its own player: never show the same video twice.
  const embed = storyVideoUrl && !shortId ? getEmbedUrl(storyVideoUrl) : null;
  const paragraphs = storyContent
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const hasPanel = Boolean(
    storyTitle || paragraphs.length > 0 || shortId || embed
  );
  if (!hasPanel && images.length === 0) return null;

  // Vertical video: narrow column. Wide video: the larger half. No video: the
  // title and the story share the panel.
  const columns = shortId
    ? "md:grid-cols-[minmax(0,1fr)_260px] lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20"
    : embed
      ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14"
      : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16";

  const heading = (
    <div>
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="h-px w-10 bg-gold/70" />
        <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold">
          {artworkTitle}
        </p>
      </div>
      {storyTitle ? (
        <h2 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-[-0.045em] text-[#f5ece0] md:text-5xl lg:text-6xl">
          <GradientTitle text={storyTitle} variant="dark" />
        </h2>
      ) : null}
    </div>
  );

  const story =
    paragraphs.length > 0 ? (
      <div className="max-w-xl space-y-5">
        {paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className={`whitespace-pre-line ${
              index === 0
                ? "text-lg leading-8 text-[#f5ece0]/90 md:text-xl md:leading-9"
                : "text-base leading-8 text-[#f5ece0]/65"
            }`}
          >
            {paragraph}
          </p>
        ))}
      </div>
    ) : null;

  return (
    <section className="mt-20 md:mt-28">
      {hasPanel ? (
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <div className="relative overflow-hidden rounded-[32px] bg-espresso-deep px-6 py-12 shadow-[0_40px_90px_rgba(40,28,15,0.22)] sm:px-10 md:rounded-[40px] md:px-14 md:py-16 lg:px-20 lg:py-20">
            {/* Warm studio light */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_90%_at_85%_45%,rgba(201,162,75,0.20),transparent_70%),radial-gradient(50%_60%_at_0%_0%,rgba(185,106,47,0.16),transparent_70%)]"
            />

            <div
              className={`relative grid items-center gap-10 ${columns}`}
            >
              {shortId || embed ? (
                <div className="space-y-8 md:space-y-10">
                  {heading}
                  {story}
                </div>
              ) : (
                <>
                  <div className="self-start">{heading}</div>
                  {story}
                </>
              )}

              {shortId ? (
                <div className="mx-auto w-full max-w-[280px] rounded-[34px] border border-white/10 bg-white/[0.04] p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.55)] md:max-w-none">
                  <AtelierShortPlayer
                    videoId={shortId}
                    title={`${artworkTitle} – ${storyTitle}`}
                  />
                </div>
              ) : embed ? (
                <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                  <div className="relative aspect-video w-full overflow-hidden rounded-[22px]">
                    <iframe
                      src={embed.url}
                      title={`${artworkTitle} – ${storyTitle}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                    {embed.isYoutube ? (
                      <div className="absolute inset-0" aria-hidden="true" />
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {images.length > 0 ? (
        <div className={hasPanel ? "mt-14 md:mt-20" : ""}>
          <AtelierCarousel images={images} />
        </div>
      ) : null}
    </section>
  );
}

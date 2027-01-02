// src/components/sculptures/AtelierStorySection.tsx

import AtelierCarousel from "@/components/sculptures/AtelierCarousel";
import AtelierShortPlayer from "@/components/sculptures/AtelierShortPlayer";
import AtelierTitle from "@/components/sculptures/AtelierTitle";
import type { ArtworkStoryImage } from "@/types/artwork";

type Props = {
  artworkTitle: string;
  coverUrl?: string | null;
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

/** Side padding of the panel. */
const GUTTER = "px-6 sm:px-10 md:px-14 lg:px-16";
/** Same left edge inside the photo tray, once its own margin is taken off. */
const TRAY_GUTTER = "px-3 sm:px-6 md:px-8 lg:px-10";

/** Shorts are vertical, so they get their own player. */
function getShortId(url: string): string | null {
  return url.match(/youtube\.com\/shorts\/([\w-]+)/)?.[1] ?? null;
}

export default function AtelierStorySection({
  artworkTitle,
  coverUrl,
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

  const hasStory = Boolean(
    storyTitle || paragraphs.length > 0 || shortId || embed
  );
  if (!hasStory && images.length === 0) return null;

  // Vertical video: narrow column. Wide video: the larger half. No video: the
  // title and the story share the panel.
  const columns = shortId
    ? "md:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20"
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
      {storyTitle ? <AtelierTitle text={storyTitle} /> : null}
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
                : "text-base leading-8 text-[#f5ece0]/75"
            }`}
          >
            {paragraph}
          </p>
        ))}
      </div>
    ) : null;

  return (
    <section className="mt-20 md:mt-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-6">
        <div className={`relative isolate overflow-hidden rounded-[32px] bg-espresso-deep pt-10 shadow-[0_40px_90px_rgba(40,28,15,0.28)] md:rounded-[40px] md:pt-14 ${
            images.length > 0 ? "pb-3 sm:pb-4 md:pb-6" : "pb-10 md:pb-14"
          }`}>
          {/* Out-of-focus studio lights, drifting slowly behind the glass. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          >
            <div className="studio-light absolute -right-[12%] -top-[30%] aspect-square w-[95%] bg-[radial-gradient(closest-side,rgba(201,162,75,0.42),rgba(201,162,75,0.15)_55%,transparent)] md:w-[62%]" />
            <div className="studio-light absolute -bottom-[45%] right-[8%] aspect-square w-[110%] bg-[radial-gradient(closest-side,rgba(208,98,45,0.5),rgba(185,80,47,0.18)_55%,transparent)] [animation-delay:-8s] md:w-[66%]" />
            <div className="studio-light absolute -bottom-[40%] -left-[20%] aspect-square w-[90%] bg-[radial-gradient(closest-side,rgba(150,62,92,0.42),rgba(150,62,92,0.15)_55%,transparent)] [animation-delay:-15s] md:w-[52%]" />
            <div className="film-grain absolute inset-0" />
          </div>

          {hasStory ? (
            <div
              className={`relative grid items-center gap-10 ${GUTTER} ${columns}`}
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
                    posterUrl={coverUrl}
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
          ) : null}

          {images.length > 0 ? (
            <div
              className={`mx-3 overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.055] py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-2xl sm:mx-4 md:mx-6 md:rounded-[28px] md:py-5 ${
                hasStory ? "mt-10" : ""
              }`}
            >
              <AtelierCarousel images={images} gutterClassName={TRAY_GUTTER} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

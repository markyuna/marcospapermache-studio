// src/components/sculptures/room-preview/compose.ts
// Renders the room photo + placed sculpture into one image, at the photo's own
// resolution, so the visitor can download or share what they see on screen.
// Every position is a fraction of the photo (see Placement), so the export
// matches the on-screen preview whatever the screen size.

export type Placement = {
  /** Centre of the sculpture, as a fraction of the photo width / height. */
  cx: number;
  cy: number;
  /** Sculpture height as a fraction of the photo height. */
  h: number;
  /** Degrees, clockwise. */
  rotation: number;
  flip: boolean;
  /** CSS-style brightness multiplier (1 = unchanged). */
  light: number;
  shadow: boolean;
};

const EXPORT_MAX_SIDE = 2400;

/** Drop shadow, in px of the rendered sculpture height. Shared with the CSS. */
export function shadowMetrics(sculptureHeightPx: number) {
  return {
    offsetY: sculptureHeightPx * 0.02,
    blur: sculptureHeightPx * 0.035,
    color: "rgba(0, 0, 0, 0.35)",
  };
}

function brightened(
  source: HTMLImageElement,
  width: number,
  height: number,
  light: number
): CanvasImageSource {
  if (Math.abs(light - 1) < 0.005) return source;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  // Same maths as CSS brightness(): multiply each channel. Done by hand
  // because CanvasRenderingContext2D.filter is missing in older Safari.
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, data[i] * light);
    data[i + 1] = Math.min(255, data[i + 1] * light);
    data[i + 2] = Math.min(255, data[i + 2] * light);
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

export async function composeRoomImage({
  room,
  cutout,
  placement,
  caption,
}: {
  room: HTMLImageElement;
  cutout: HTMLImageElement;
  placement: Placement;
  caption: string;
}): Promise<Blob> {
  const naturalW = room.naturalWidth;
  const naturalH = room.naturalHeight;
  const k = Math.min(1, EXPORT_MAX_SIDE / Math.max(naturalW, naturalH));
  const width = Math.round(naturalW * k);
  const height = Math.round(naturalH * k);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  ctx.drawImage(room, 0, 0, width, height);

  const sh = placement.h * height;
  const sw = sh * (cutout.naturalWidth / cutout.naturalHeight);
  const source = brightened(cutout, sw, sh, placement.light);

  ctx.save();
  if (placement.shadow) {
    const shadow = shadowMetrics(sh);
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
    ctx.shadowOffsetY = shadow.offsetY;
  }
  ctx.translate(placement.cx * width, placement.cy * height);
  ctx.rotate((placement.rotation * Math.PI) / 180);
  ctx.scale(placement.flip ? -1 : 1, 1);
  ctx.drawImage(source, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();

  // Discreet credit, bottom-right, so a shared picture leads back to the site.
  const fontSize = Math.max(12, Math.round(Math.min(width, height) * 0.022));
  const margin = Math.round(fontSize * 0.9);
  ctx.save();
  ctx.font = `500 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = fontSize * 0.4;
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fillText(caption, width - margin, height - margin);
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/jpeg",
      0.9
    );
  });
}

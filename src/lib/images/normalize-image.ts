const DEFAULT_MAX_SIDE = 1024;
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024;
const JPEG_QUALITIES = [0.85, 0.75, 0.65];
const DEFAULT_MAX_OUTPUT_BYTES = 3.5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type ImageErrorKey = "badType" | "tooLarge" | "unreadable";

export class ImageNormalizeError extends Error {
  constructor(readonly key: ImageErrorKey) {
    super(key);
  }
}

type Decoded = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decodeImage(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to the <img> decoder (e.g. Safari decoding a HEIC).
    }
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = objectUrl;
    });

    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(objectUrl),
    };
  } catch {
    URL.revokeObjectURL(objectUrl);
    const typeAllowed = ALLOWED_TYPES.includes(file.type);
    throw new ImageNormalizeError(typeAllowed ? "unreadable" : "badType");
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
}

/**
 * Browser-only. Downscales and re-encodes a picked photo as JPEG so it fits
 * under the hosting platform's request body limit (4.5 MB on Vercel).
 */
export async function normalizeImage(
  file: File,
  {
    maxSide = DEFAULT_MAX_SIDE,
    maxOutputBytes = DEFAULT_MAX_OUTPUT_BYTES,
  }: { maxSide?: number; maxOutputBytes?: number } = {},
): Promise<File> {
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new ImageNormalizeError("tooLarge");
  }

  const decoded = await decodeImage(file);

  try {
    if (!decoded.width || !decoded.height) {
      throw new ImageNormalizeError("unreadable");
    }

    const scale = Math.min(1, maxSide / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new ImageNormalizeError("unreadable");
    }

    // White backdrop so transparent PNGs don't turn black in the JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(decoded.source, 0, 0, width, height);

    for (const quality of JPEG_QUALITIES) {
      const blob = await canvasToJpeg(canvas, quality);

      if (!blob) {
        throw new ImageNormalizeError("unreadable");
      }

      if (blob.size <= maxOutputBytes) {
        return new File([blob], "reference.jpg", { type: "image/jpeg" });
      }
    }

    throw new ImageNormalizeError("tooLarge");
  } finally {
    decoded.release();
  }
}

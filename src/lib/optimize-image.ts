import sharp from "sharp";

const MAX_DIMENSION = 2400;

/**
 * Converts an upload to WebP before it goes to storage. Done on the server
 * because iOS Safari can't encode WebP from a canvas.
 */
export async function optimizeImage(file: File) {
  const buffer = await sharp(await file.arrayBuffer(), { animated: true })
    // Apply the EXIF orientation: the metadata is dropped from the output.
    .rotate()
    .resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    // effort 2 takes half the CPU of the default 4, for files about 5% larger.
    .webp({ quality: 82, effort: 2 })
    .toBuffer();

  const name =
    file.name
      .trim()
      .replace(/\.\w+$/, "")
      .replace(/\s+/g, "-")
      .replace(/[^\w.-]/g, "") || "image";

  return { buffer, fileName: `${name}.webp`, contentType: "image/webp" };
}

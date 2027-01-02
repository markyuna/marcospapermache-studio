// Vercel rejects request bodies over 4.5 MB before they reach the API route,
// so images are sent one per request and heavy ones are shrunk in the browser.
// Photos in HEIC, which the server can't read, are converted there too.

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_DIMENSION = 2400;

/**
 * HEIC is the iPhone's photo format. Only Safari can display it, and the image
 * library on the server can't read it. Checked on the content, because Windows
 * gives these files no type.
 */
async function isHeic(file: File) {
  const header = await file.slice(4, 32).text();
  return (
    /^ftyp(hei[cxms]|hev[cxms]|mif1|msf1)/.test(header) &&
    !header.includes("avif")
  );
}

async function decodeHeic(file: File) {
  // Large decoder: only downloaded when there is a HEIC photo to convert.
  const { heicTo } = await import("heic-to/next");
  return heicTo({ blob: file, type: "bitmap" });
}

/** Makes a picked photo ready to send: HEIC and heavy files become a JPEG. */
export async function prepareImage(file: File): Promise<File> {
  const heic = await isHeic(file);
  if (!heic && file.size <= MAX_UPLOAD_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = heic ? await decodeHeic(file) : await createImageBitmap(file);
  } catch {
    throw new Error(
      `Impossible de lire ${file.name}. Enregistre la photo en JPEG et réessaie.`
    );
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error(`Impossible de réduire ${file.name}.`);

  // JPEG has no transparency: paint white first so it doesn't turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85)
  );
  if (!blob) throw new Error(`Impossible de réduire ${file.name}.`);

  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
}

/**
 * Uploads the files one by one. `onUploaded` runs after each success, so a
 * failure half-way leaves only the unsent files to retry.
 */
export async function uploadImagesOneByOne(
  url: string,
  files: File[],
  handleResponse: (response: Response) => Promise<unknown>,
  onUploaded: (file: File) => void
) {
  for (const file of files) {
    const formData = new FormData();
    formData.append("images", await prepareImage(file));

    await handleResponse(await fetch(url, { method: "POST", body: formData }));
    onUploaded(file);
  }
}

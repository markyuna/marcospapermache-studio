// Vercel rejects request bodies over 4.5 MB before they reach the API route,
// so images are sent one per request and heavy ones are shrunk in the browser.

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_DIMENSION = 2400;

async function shrinkImage(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;

  const bitmap = await createImageBitmap(file);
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
    formData.append("images", await shrinkImage(file));

    await handleResponse(await fetch(url, { method: "POST", body: formData }));
    onUploaded(file);
  }
}

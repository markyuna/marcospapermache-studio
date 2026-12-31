// Converts an artwork's older JPEG/PNG images to WebP. The original files stay
// in storage: only the database rows move to the new copy.

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-auth";
import { optimizeImage } from "@/lib/optimize-image";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const maxDuration = 60;

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: artworkId } = await context.params;
  const storage = supabaseAdmin.storage.from("artworks");
  let converted = 0;

  try {
    for (const table of ["artwork_images", "artwork_story_images"]) {
      const { data: images, error } = await supabaseAdmin
        .from(table)
        .select("id, storage_path")
        .eq("artwork_id", artworkId);

      if (error) throw new Error(error.message);

      for (const image of images ?? []) {
        const path: string | null = image.storage_path;
        if (!path || /\.webp$/i.test(path)) continue;

        const download = await storage.download(path);
        if (download.error) throw new Error(download.error.message);

        const { buffer, contentType } = await optimizeImage(
          new File([download.data], path)
        );
        // Keep the original when WebP would not save anything.
        if (buffer.length >= download.data.size) continue;

        const newPath = `${path.replace(/\.\w+$/, "")}-${Date.now()}.webp`;
        const upload = await storage.upload(newPath, buffer, {
          cacheControl: "3600",
          contentType,
        });
        if (upload.error) throw new Error(upload.error.message);

        const update = await supabaseAdmin
          .from(table)
          .update({
            storage_path: newPath,
            image_url: storage.getPublicUrl(newPath).data.publicUrl,
          })
          .eq("id", image.id);

        if (update.error) {
          await storage.remove([newPath]);
          throw new Error(update.error.message);
        }

        converted += 1;
      }
    }

    return NextResponse.json({ success: true, converted });
  } catch (error: unknown) {
    console.error("POST /api/admin/artworks/[id]/optimize-images error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    );
  } finally {
    // Also after a failure: the images converted before it are already live.
    revalidateTag("artworks", {});
    revalidatePath(`/admin/artworks/${artworkId}`);
  }
}

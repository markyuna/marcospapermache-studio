// src/app/api/admin/artworks/[id]/cutout/route.ts
// Cut-out of a sculpture on a transparent background, used by the public
// "Voir chez moi" room preview. One per artwork: uploading replaces it.

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import sharp from "sharp";

import { requireAdmin } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ArtworkCutoutRow = {
  id: string;
  slug: string;
  cutout_storage_path: string | null;
};

// Vercel functions reject request bodies above ~4.5 MB; the admin page
// downsizes the file before sending it, this is the backstop.
const MAX_BYTES = 4.4 * 1024 * 1024;
const MAX_SIDE = 1600;
const MIN_SIDE = 80;
const BUCKET = "artworks";

class CutoutError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
  }
}

async function getArtwork(id: string) {
  const { data, error } = await supabaseAdmin
    .from("artworks")
    .select("id, slug, cutout_storage_path")
    .eq("id", id)
    .maybeSingle<ArtworkCutoutRow>();

  if (error) throw new CutoutError("Impossible de récupérer l’œuvre.", 500);
  if (!data) throw new CutoutError("Œuvre introuvable.", 404);
  return data;
}

/**
 * Checks the image really has transparency, trims the empty margins (so the
 * image is exactly the sculpture's bounding box: the room preview derives the
 * real height from its aspect ratio) and re-encodes it as WebP.
 */
async function processCutout(bytes: Buffer) {
  let oriented: Buffer;
  try {
    oriented = await sharp(bytes).rotate().png().toBuffer();
  } catch {
    throw new CutoutError("Fichier image illisible.");
  }

  const metadata = await sharp(oriented).metadata();
  const stats = await sharp(oriented).stats();

  if (!metadata.hasAlpha || stats.isOpaque) {
    throw new CutoutError(
      "Cette image n’a pas de fond transparent. Utilise un PNG ou WebP détouré."
    );
  }

  let trimmed = oriented;
  try {
    trimmed = await sharp(oriented).trim({ threshold: 1 }).toBuffer();
  } catch {
    // Nothing to trim (or an all-transparent image, caught just below).
  }

  const { data, info } = await sharp(trimmed)
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100, effort: 5 })
    .toBuffer({ resolveWithObject: true });

  if (info.width < MIN_SIDE || info.height < MIN_SIDE) {
    throw new CutoutError("Image trop petite une fois détourée.");
  }

  return { buffer: data, width: info.width, height: info.height };
}

function revalidate(id: string) {
  revalidateTag("artworks", {});
  revalidatePath("/admin/artworks");
  revalidatePath(`/admin/artworks/${id}`);
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let uploadedPath: string | null = null;

  try {
    const { id } = await context.params;
    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File) || file.size === 0) {
      throw new CutoutError("Aucune image fournie.");
    }
    if (file.size > MAX_BYTES) {
      throw new CutoutError("Image trop lourde (4 Mo maximum).", 413);
    }

    const artwork = await getArtwork(id);
    const processed = await processCutout(Buffer.from(await file.arrayBuffer()));

    const path = `${artwork.slug}/cutout-${Date.now()}.webp`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, processed.buffer, {
        contentType: "image/webp",
        // The file name changes on every upload, so it can be cached for good.
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) throw new CutoutError(uploadError.message, 500);
    uploadedPath = path;

    const { data: publicUrl } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);

    const { error: updateError } = await supabaseAdmin
      .from("artworks")
      .update({ cutout_url: publicUrl.publicUrl, cutout_storage_path: path })
      .eq("id", id);

    if (updateError) throw new CutoutError(updateError.message, 500);
    uploadedPath = null;

    if (artwork.cutout_storage_path && artwork.cutout_storage_path !== path) {
      await supabaseAdmin.storage.from(BUCKET).remove([artwork.cutout_storage_path]);
    }

    revalidate(id);

    return NextResponse.json({
      success: true,
      cutout_url: publicUrl.publicUrl,
      width: processed.width,
      height: processed.height,
    });
  } catch (error) {
    if (uploadedPath) {
      await supabaseAdmin.storage.from(BUCKET).remove([uploadedPath]);
    }

    if (error instanceof CutoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("POST /api/admin/artworks/[id]/cutout error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const artwork = await getArtwork(id);

    const { error: updateError } = await supabaseAdmin
      .from("artworks")
      .update({ cutout_url: null, cutout_storage_path: null })
      .eq("id", id);

    if (updateError) throw new CutoutError(updateError.message, 500);

    if (artwork.cutout_storage_path) {
      await supabaseAdmin.storage.from(BUCKET).remove([artwork.cutout_storage_path]);
    }

    revalidate(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof CutoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("DELETE /api/admin/artworks/[id]/cutout error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

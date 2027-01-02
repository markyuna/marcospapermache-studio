// src/app/api/admin/artworks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-auth";
import {
  ARTWORK_FIELD_LABELS,
  ARTWORK_FIELDS,
  toFieldText,
  type ArtworkField,
} from "@/lib/artwork-fields";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/** Turns the form's text back into what the column stores. */
function toColumnValue(field: ArtworkField, text: string) {
  if (field === "is_featured") return text === "true";
  if (!text) return null;
  return field === "year" ? Number(text) : text;
}

/**
 * Updates only the fields listed in `changes`. `expected` holds what the admin
 * page had read for each of them: if someone stored something else since, nothing
 * is written and the admin is told.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    // Pages opened before this format existed send every field at once.
    if (!body?.changes || !body?.expected) {
      return NextResponse.json(
        {
          error:
            "Cette page est trop ancienne. Recharge-la avant d’enregistrer.",
        },
        { status: 409 }
      );
    }

    const changes: Partial<Record<ArtworkField, string>> = {};
    for (const field of ARTWORK_FIELDS) {
      if (field in body.changes) {
        changes[field] = toFieldText(field, body.changes[field]);
      }
    }
    const changedFields = Object.keys(changes) as ArtworkField[];

    if (changes.title === "") {
      return NextResponse.json(
        { error: "Le titre est requis." },
        { status: 400 }
      );
    }

    if (changes.slug === "") {
      return NextResponse.json(
        { error: "Le slug est requis." },
        { status: 400 }
      );
    }

    if (changes.year && !/^\d+$/.test(changes.year)) {
      return NextResponse.json(
        { error: "L’année doit être un nombre valide." },
        { status: 400 }
      );
    }

    if (changedFields.length === 0) {
      return NextResponse.json({ success: true });
    }

    const { data: current, error: currentError } = await supabaseAdmin
      .from("artworks")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (currentError) {
      console.error("Erreur lecture artwork:", currentError);
      return NextResponse.json(
        { error: "Impossible de lire l’œuvre." },
        { status: 500 }
      );
    }

    if (!current) {
      return NextResponse.json(
        { error: "Cette œuvre n’existe plus." },
        { status: 404 }
      );
    }

    const conflicts = changedFields.filter((field) => {
      const now = toFieldText(field, current[field]);
      return (
        now !== toFieldText(field, body.expected[field]) &&
        now !== changes[field]
      );
    });

    if (conflicts.length > 0) {
      const names = conflicts
        .map((field) => `« ${ARTWORK_FIELD_LABELS[field]} »`)
        .join(", ");

      return NextResponse.json(
        {
          error: `Rien n’a été enregistré : ${names} a changé depuis l’ouverture de cette page. Copie ton texte, recharge la page, puis recommence.`,
        },
        { status: 409 }
      );
    }

    if (changes.slug) {
      const { data: existingArtwork, error: slugCheckError } = await supabaseAdmin
        .from("artworks")
        .select("id")
        .eq("slug", changes.slug)
        .neq("id", id)
        .maybeSingle();

      if (slugCheckError) {
        console.error("Erreur vérification slug:", slugCheckError);
        return NextResponse.json(
          { error: "Impossible de vérifier le slug." },
          { status: 500 }
        );
      }

      if (existingArtwork) {
        return NextResponse.json(
          { error: "Une autre œuvre utilise déjà ce slug." },
          { status: 409 }
        );
      }
    }

    const { error: updateArtworkError } = await supabaseAdmin
      .from("artworks")
      .update(
        Object.fromEntries(
          changedFields.map((field) => [
            field,
            toColumnValue(field, changes[field] ?? ""),
          ])
        )
      )
      .eq("id", id);

    if (updateArtworkError) {
      console.error("Erreur update artwork:", updateArtworkError);
      return NextResponse.json(
        { error: "Impossible de mettre à jour l’œuvre." },
        { status: 500 }
      );
    }

    revalidateTag("artworks", {});
    revalidatePath("/admin/artworks");
    revalidatePath(`/admin/artworks/${id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/admin/artworks/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;

    const { error: artworkError } = await supabaseAdmin
      .from("artworks")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (artworkError) {
      console.error("Erreur récupération artwork:", artworkError);
      return NextResponse.json(
        { error: "Impossible de récupérer l’œuvre." },
        { status: 500 }
      );
    }

    const { data: images, error: imagesError } = await supabaseAdmin
      .from("artwork_images")
      .select("storage_path")
      .eq("artwork_id", id);

    if (imagesError) {
      console.error("Erreur récupération images artwork:", imagesError);
      return NextResponse.json(
        { error: "Impossible de récupérer les images." },
        { status: 500 }
      );
    }

    const pathsToDelete =
      images
        ?.map((img) => img.storage_path)
        .filter((path): path is string => Boolean(path)) ?? [];

    if (pathsToDelete.length > 0) {
      const { error: storageError } = await supabaseAdmin.storage
        .from("artworks")
        .remove(pathsToDelete);

      if (storageError) {
        console.error("Erreur suppression fichiers artwork:", storageError);
      }
    }

    const { error: deleteImagesError } = await supabaseAdmin
      .from("artwork_images")
      .delete()
      .eq("artwork_id", id);

    if (deleteImagesError) {
      console.error("Erreur suppression images:", deleteImagesError);
      return NextResponse.json(
        { error: "Impossible de supprimer les images." },
        { status: 500 }
      );
    }

    const { data: storyImages } = await supabaseAdmin
      .from("artwork_story_images")
      .select("storage_path")
      .eq("artwork_id", id);

    const storyPathsToDelete =
      storyImages
        ?.map((img) => img.storage_path)
        .filter((path): path is string => Boolean(path)) ?? [];

    if (storyPathsToDelete.length > 0) {
      await supabaseAdmin.storage.from("artworks").remove(storyPathsToDelete);
    }

    await supabaseAdmin.from("artwork_story_images").delete().eq("artwork_id", id);

    const { error: deleteArtworkError } = await supabaseAdmin
      .from("artworks")
      .delete()
      .eq("id", id);

    if (deleteArtworkError) {
      console.error("Erreur suppression artwork:", deleteArtworkError);
      return NextResponse.json(
        { error: "Impossible de supprimer l’œuvre." },
        { status: 500 }
      );
    }

    revalidateTag("artworks", {});
    revalidatePath("/admin/artworks");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/artworks/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
-- "Voir chez moi" (room preview): a cut-out of each sculpture, on a
-- transparent background, that visitors place on a photo of their own room.
--
-- NOT EXECUTED. Review it, then run it in the Supabase SQL editor (or via
-- `apply_migration`) BEFORE deploying the code that reads these columns:
-- the sculpture pages select them. Idempotent: safe to run twice.
--
-- The image itself lives in the existing public `artworks` Storage bucket
-- (`<slug>/cutout-<timestamp>.webp`), uploaded from the admin artwork page.
-- Both columns stay NULL until a cut-out is uploaded; the "Voir chez moi"
-- button only appears on sculptures that have one.

alter table public.artworks
  add column if not exists cutout_url text,
  add column if not exists cutout_storage_path text;

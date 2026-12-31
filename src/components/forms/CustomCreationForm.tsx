"use client";

import { useSearchParams } from "next/navigation";

import CommandeForm from "@/components/forms/CommandeForm";

// Reads the piece (?piece=&pieceTitle=) and the customer's details in the
// browser, so the page itself stays static. Rendered inside <Suspense> because
// useSearchParams opts the page out of static rendering otherwise.
export default function CustomCreationForm() {
  const searchParams = useSearchParams();

  return (
    <CommandeForm
      dark
      prefillFromAccount
      referencePieceSlug={searchParams.get("piece") ?? ""}
      referencePieceTitle={searchParams.get("pieceTitle") ?? ""}
    />
  );
}

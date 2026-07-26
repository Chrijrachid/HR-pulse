import { z } from "zod";

export const policyInputSchema = z.object({
  title: z.string().trim().min(2, "Titre trop court").max(200),
  body: z.string().trim().min(1, "Le contenu est obligatoire"),
  categoryId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
});

export type PolicyInput = z.infer<typeof policyInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(100),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

/** Génère un slug URL-safe à partir d'un nom de catégorie. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // enlève les accents
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

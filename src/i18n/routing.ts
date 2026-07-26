import { defineRouting } from "next-intl/routing";

// FR par défaut ; EN ajoutable plus tard (mêmes clés dans messages/en.json).
// Prêt RTL : ajouter 'ar' ici et une entrée dans localeDirection.
export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "fr",
  // 'always' : toutes les URLs sont préfixées (/fr/..., /en/...) → routage et
  // garde d'auth prévisibles. La racine "/" redirige vers "/fr".
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];

export const localeDirection: Record<string, "ltr" | "rtl"> = {
  fr: "ltr",
  en: "ltr",
  // ar: "rtl",
};

export function getDirection(locale: string): "ltr" | "rtl" {
  return localeDirection[locale] ?? "ltr";
}

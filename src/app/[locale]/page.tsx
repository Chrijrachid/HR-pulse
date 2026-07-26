import { redirect } from "next/navigation";

// Index de la locale → redirige vers le tableau de bord (la garde d'auth du
// middleware renvoie les visiteurs non connectés vers /login).
export default async function LocaleIndex({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/dashboard`);
}

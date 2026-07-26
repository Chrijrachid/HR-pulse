import "dotenv/config";
import { PrismaClient, type Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

const DEMO_PASSWORD = "password123";

// Catégories RH typiques d'un employeur marocain (Code du travail).
const CATEGORIES = [
  "Règlement intérieur",
  "Congés et absences",
  "Temps de travail",
  "Santé et sécurité au travail",
  "Rémunération et paie",
  "Code de conduite et éthique",
  "Protection des données (loi 09-08)",
  "Lutte contre le harcèlement",
  "Télétravail",
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

type SeedPolicy = {
  title: string;
  category: string;
  status: "DRAFT" | "PUBLISHED";
  body: string;
};

const POLICIES: SeedPolicy[] = [
  {
    title: "Politique de congés payés",
    category: "Congés et absences",
    status: "PUBLISHED",
    body: `# Politique de congés payés

Conformément au **Code du travail marocain**, chaque salarié acquiert un droit à
congé annuel payé de **1,5 jour ouvrable par mois** de travail effectif, soit
**18 jours ouvrables par an**.

## Acquisition
- Le droit est ouvert après **6 mois** de service continu.
- Le décompte s'effectue en jours ouvrables.

## Demande
1. Déposer la demande via la plateforme RH au moins **15 jours** à l'avance.
2. Validation par le manager, puis confirmation RH.

## Report
Les congés non pris peuvent être reportés dans la limite prévue par la loi.`,
  },
  {
    title: "Règlement intérieur",
    category: "Règlement intérieur",
    status: "PUBLISHED",
    body: `# Règlement intérieur

Le présent règlement précise les règles applicables en matière de **discipline**,
d'**hygiène** et de **sécurité** au sein de l'entreprise.

## Horaires
Les horaires de travail sont affichés et communiqués à chaque salarié.

## Discipline
Tout manquement peut donner lieu à une sanction proportionnée, dans le respect
de la procédure légale.`,
  },
  {
    title: "Charte de télétravail",
    category: "Télétravail",
    status: "PUBLISHED",
    body: `# Charte de télétravail

Le télétravail est possible en accord avec le manager, selon les nécessités de
service.

## Principes
- Jusqu'à **2 jours** de télétravail par semaine.
- Maintien de la **disponibilité** pendant les heures de travail.
- Respect de la **confidentialité** des données.`,
  },
  {
    title: "Politique de protection des données (loi 09-08)",
    category: "Protection des données (loi 09-08)",
    status: "PUBLISHED",
    body: `# Protection des données personnelles

Conformément à la **loi 09-08** relative à la protection des personnes physiques
à l'égard du traitement des données à caractère personnel (CNDP) :

- Les données des salariés sont traitées de manière **licite et loyale**.
- Chaque salarié dispose d'un **droit d'accès** et de **rectification**.
- Toute violation de données doit être signalée sans délai au référent.`,
  },
  {
    title: "Politique santé et sécurité au travail",
    category: "Santé et sécurité au travail",
    status: "PUBLISHED",
    body: `# Santé et sécurité au travail

La prévention des risques professionnels est une priorité.

## Obligations
- Respecter les **consignes de sécurité** affichées.
- Porter les **équipements de protection** requis.
- Signaler tout **accident** ou situation dangereuse au responsable.`,
  },
  {
    title: "Politique anti-harcèlement (brouillon)",
    category: "Lutte contre le harcèlement",
    status: "DRAFT",
    body: `# Politique de lutte contre le harcèlement

_Document en cours de rédaction._

L'entreprise applique une **tolérance zéro** à l'égard de toute forme de
harcèlement moral ou sexuel.`,
  },
];

async function reset() {
  await db.policyAcknowledgement.deleteMany();
  await db.policyVersion.deleteMany();
  await db.policy.deleteMany();
  await db.policyCategory.deleteMany();
  await db.user.deleteMany();
  await db.company.deleteMany();
}

async function seedCompany(opts: {
  name: string;
  slug: string;
  employees: Array<{ email: string; name: string }>;
  hrAdmin: { email: string; name: string };
  withData: boolean;
}) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const company = await db.company.create({
    data: { name: opts.name, slug: opts.slug, locale: "fr" },
  });

  const mkUser = (
    email: string,
    name: string,
    role: Role,
  ) =>
    db.user.create({
      data: {
        companyId: company.id,
        email: email.toLowerCase(),
        name,
        role,
        passwordHash,
      },
    });

  const admin = await mkUser(opts.hrAdmin.email, opts.hrAdmin.name, "HR_ADMIN");
  const employees = [];
  for (const e of opts.employees) {
    employees.push(await mkUser(e.email, e.name, "EMPLOYEE"));
  }

  if (!opts.withData) {
    return { company, admin, employees };
  }

  // Catégories
  const categoryByName = new Map<string, string>();
  for (const name of CATEGORIES) {
    const cat = await db.policyCategory.create({
      data: { companyId: company.id, name, slug: slugify(name) },
    });
    categoryByName.set(name, cat.id);
  }

  // Politiques + version 1
  const publishedPolicies = [];
  for (const p of POLICIES) {
    const policy = await db.policy.create({
      data: {
        companyId: company.id,
        title: p.title,
        categoryId: categoryByName.get(p.category) ?? null,
        status: p.status,
        currentVersion: 1,
        publishDate: p.status === "PUBLISHED" ? new Date() : null,
        versions: {
          create: { version: 1, title: p.title, body: p.body, authorId: admin.id },
        },
      },
      include: { versions: true },
    });
    if (p.status === "PUBLISHED") publishedPolicies.push(policy);
  }

  // Accusés de lecture : le premier employé lit les 2 premières politiques publiées.
  const reader = employees[0];
  if (reader) {
    for (const policy of publishedPolicies.slice(0, 2)) {
      const v1 = policy.versions.find((v) => v.version === 1);
      if (!v1) continue;
      await db.policyAcknowledgement.create({
        data: {
          companyId: company.id,
          policyId: policy.id,
          policyVersionId: v1.id,
          userId: reader.id,
        },
      });
    }
  }

  return { company, admin, employees };
}

async function main() {
  await reset();

  await seedCompany({
    name: "ACME Maroc",
    slug: "acme",
    hrAdmin: { email: "rh@acme.ma", name: "Salma Bennani" },
    employees: [
      { email: "youssef@acme.ma", name: "Youssef El Amrani" },
      { email: "fatima@acme.ma", name: "Fatima Zahra" },
      { email: "karim@acme.ma", name: "Karim Alaoui" },
    ],
    withData: true,
  });

  await seedCompany({
    name: "Atlas Services",
    slug: "atlas",
    hrAdmin: { email: "rh@atlas.ma", name: "Nadia Tazi" },
    employees: [
      { email: "omar@atlas.ma", name: "Omar Fassi" },
      { email: "sara@atlas.ma", name: "Sara Idrissi" },
    ],
    withData: true,
  });

  console.log("✅ Seed terminé.");
  console.log(`   Mot de passe de démo pour tous les comptes : ${DEMO_PASSWORD}`);
  console.log("   Entreprises : acme, atlas");
  console.log("   Admin RH  : rh@acme.ma / rh@atlas.ma");
  console.log("   Employés  : youssef@acme.ma, fatima@acme.ma, …");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

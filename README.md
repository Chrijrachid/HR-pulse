# HR-Pulse

Plateforme digitale de gestion des **politiques RH** et de la **conformité de lecture**,
en mode **SaaS multi-entreprises** (multi-tenant). Contexte : Maroc, interface en
**français** (architecture i18n prête pour l'anglais).

## Fonctionnalités (V1)

- **Référentiel de politiques RH** : catégories, rédaction en Markdown, statuts
  (brouillon / publiée / archivée), **historique de versions immuable**, recherche et
  filtres.
- **Accusé de lecture** rattaché à une version : republier une politique invalide les
  accusés précédents et remet les employés en « à lire ».
- **Tableau de bord RH** : indicateurs, accusés en attente, matrice de conformité
  lu/non-lu par politique, activité récente. Vue adaptée au rôle.
- **Rôles** : Employé, Admin RH (Super-Admin plateforme prévu).
- **Isolation multi-tenant** stricte : chaque donnée porte un `companyId` issu
  uniquement de la session.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Base de données | PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`) |
| Authentification | Auth.js (NextAuth v5) — Credentials, session JWT |
| i18n | next-intl (FR par défaut, EN prêt, groundwork RTL) |
| UI | Tailwind CSS v4 |
| Validation | Zod · **Markdown** assaini via `react-markdown` + `rehype-sanitize` |
| Tests | Vitest |

## Démarrage

Prérequis : Node 20+, une base PostgreSQL.

```bash
npm install

# 1) Configurer l'environnement
cp .env.example .env
#   - DATABASE_URL : chaîne de connexion PostgreSQL
#   - AUTH_SECRET  : générer avec `npx auth secret`

# 2) Migrer + peupler la base de démo
npm run db:migrate      # applique les migrations
npm run db:seed         # 2 entreprises + comptes de démo

# 3) Lancer
npm run dev             # http://localhost:3000  → redirige vers /fr/login
```

### Comptes de démonstration

Mot de passe pour tous les comptes : **`password123`**

| Entreprise (identifiant) | Admin RH | Employés |
|---|---|---|
| `acme` (ACME Maroc) | `rh@acme.ma` | `youssef@acme.ma`, `fatima@acme.ma`, `karim@acme.ma` |
| `atlas` (Atlas Services) | `rh@atlas.ma` | `omar@atlas.ma`, `sara@atlas.ma` |

> À la connexion, renseignez l'**identifiant entreprise** (`acme` ou `atlas`),
> l'**e-mail** et le **mot de passe**. Le même e-mail peut exister dans deux
> entreprises distinctes.

## Scripts

```bash
npm run dev         # serveur de développement
npm run build       # build de production
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm run test        # Vitest
npm run db:migrate  # prisma migrate dev
npm run db:seed     # peuplement de démo
npm run db:reset    # réinitialise la base + re-seed
```

## Architecture

```
prisma/            schema.prisma · seed.ts · migrations/
messages/          fr.json (source) · en.json
src/
  i18n/            routing · request · navigation (next-intl)
  auth/            auth.config (edge) · auth · password
  lib/             db (Prisma) · tenant · tenantScope · authz · ackState · validation/
  server/          policies/{queries,actions} · dashboard/queries · auth/actions  (server-only)
  app/[locale]/    (auth)/login · (app)/{dashboard,policies,admin}
  components/      ui · policies · dashboard · app · auth
  proxy.ts         garde d'authentification + routage de locale
```

### Isolation multi-tenant

- `companyId` provient **uniquement de la session** (`src/lib/tenant.ts`), jamais d'un
  champ de formulaire ou d'un paramètre d'URL.
- Les lectures d'un enregistrement unique utilisent `findFirst({ where: { id, companyId } })`
  (jamais `findUnique`), afin de toujours contraindre le tenant.
- `tenantWhere()` force `companyId` dans toute clause `where` (testé unitairement).
- Les gardes de rôle (`requireRole`, `requireAdminPage`) sont ré-appliquées côté serveur
  dans les pages **et** les Server Actions.

## Hors périmètre V1 (évolutions prévues)

Workflows d'absences/congés · self-service employé étendu · notifications e-mail ·
export PDF · signature électronique · activation de l'arabe (RTL).

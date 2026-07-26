import "dotenv/config";
import path from "node:path";
import { defineConfig, env } from "prisma/config";

// Config Prisma 7 : l'URL de connexion vit ici (plus dans schema.prisma).
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  datasource: {
    url: env("DATABASE_URL"),
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});

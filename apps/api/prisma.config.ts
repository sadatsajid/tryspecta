import { loadDotenv } from './src/bootstrap/load-dotenv';
import { defineConfig } from 'prisma/config';

loadDotenv(__dirname);

const DEFAULT_DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5432/tryspecta?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
  },
});

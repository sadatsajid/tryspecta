import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const databaseUrl =
      process.env.DATABASE_URL ??
      (process.env.NODE_ENV === 'production'
        ? undefined
        : 'postgresql://postgres:postgres@localhost:5432/tryspecta?schema=public');
    if (!databaseUrl) {
      throw new Error(
        'DATABASE_URL is required to initialize Prisma in production.',
      );
    }

    const pool = new Pool({ connectionString: databaseUrl });
    super({
      adapter: new PrismaPg(pool),
    });
    this.pool = pool;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
    await this.$disconnect();
  }
}

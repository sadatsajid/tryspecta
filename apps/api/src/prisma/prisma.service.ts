import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnApplicationShutdown
{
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

  /**
   * Closes the pool last, after `beforeApplicationShutdown` hooks (such as
   * the try-on worker draining its jobs) have finished using it.
   */
  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
    await this.$disconnect();
  }
}

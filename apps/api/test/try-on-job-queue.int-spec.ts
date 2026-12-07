/**
 * Runs the job queue against a real Postgres, because its guarantees
 * (SKIP LOCKED claims, conditional transitions, single refunds) are database
 * behaviour that mocks cannot show.
 *
 * Needs TEST_DATABASE_URL pointing at a migrated, disposable database.
 * Never point it at a database with data you want to keep.
 */
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/prisma/prisma.service';
import { TryOnJobQueue } from '../src/modules/try-on/try-on-job.queue';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error(
    'TEST_DATABASE_URL is required for integration tests (a disposable, migrated database).',
  );
}
process.env.DATABASE_URL = testDatabaseUrl;

const RUN_ID = randomUUID().slice(0, 8);

describe('TryOnJobQueue (Postgres)', () => {
  let prisma: PrismaService;
  let queue: TryOnJobQueue;
  let productId: string;
  /** Users created by this run. A user may have only one active job. */
  const userIds: string[] = [];

  beforeAll(async () => {
    prisma = new PrismaService();
    queue = new TryOnJobQueue(prisma);

    const product = await prisma.product.create({
      data: {
        slug: `queue-test-${RUN_ID}`,
        name: 'Queue Test Frame',
        category: 'optical',
        description: 'Integration test fixture',
        priceCents: 1000,
        currency: 'USD',
      },
    });
    productId = product.id;
  });

  afterEach(async () => {
    // Leave nothing claimable for the next test.
    await prisma.tryOnJob.deleteMany({ where: { userId: { in: userIds } } });
  });

  afterAll(async () => {
    await prisma.tryOnJob.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.onApplicationShutdown();
  });

  /** One job per new user, created one after another. */
  async function createJobs(count: number, runAfter = new Date()) {
    const jobs = [];
    for (let index = 0; index < count; index += 1) {
      const user = await prisma.user.create({
        data: {
          email: `queue-${RUN_ID}-${userIds.length}@test.invalid`,
          tryOnCreditsRemaining: 0,
        },
      });
      userIds.push(user.id);
      jobs.push(
        await prisma.tryOnJob.create({
          data: {
            userId: user.id,
            productId,
            providerName: 'test',
            consentVersion: 'v2',
            status: 'pending',
            runAfter,
          },
        }),
      );
    }
    return jobs;
  }

  /** Claims only this run's jobs; other rows in the database are ignored. */
  async function claimOwn(limit: number) {
    const claimed = await queue.claim(limit);
    const own = await prisma.tryOnJob.findMany({
      where: {
        userId: { in: userIds },
        id: { in: claimed.map((job) => job.id) },
      },
      select: { id: true },
    });
    const ownIds = new Set(own.map((job) => job.id));
    return claimed.filter((job) => ownIds.has(job.id));
  }

  it('lets concurrent workers claim each job exactly once', async () => {
    const jobs = await createJobs(12);

    const batches = await Promise.all(
      Array.from({ length: 6 }, () => claimOwn(3)),
    );
    const claimedIds = batches.flat().map((job) => job.id);

    expect(new Set(claimedIds).size).toBe(claimedIds.length);
    expect(new Set(claimedIds)).toEqual(new Set(jobs.map((job) => job.id)));

    const rows = await prisma.tryOnJob.findMany({
      where: { id: { in: jobs.map((job) => job.id) } },
    });
    for (const row of rows) {
      expect(row.status).toBe('processing');
      expect(row.attemptCount).toBe(1);
      expect(row.startedAt).not.toBeNull();
    }
  });

  it('does not claim a job before its runAfter', async () => {
    await createJobs(1, new Date(Date.now() + 60_000));

    expect(await claimOwn(5)).toEqual([]);
  });

  it('stores claim times in UTC like Prisma does', async () => {
    await createJobs(1);
    const before = Date.now();

    const [claimed] = await claimOwn(1);
    const row = await prisma.tryOnJob.findUniqueOrThrow({
      where: { id: claimed.id },
    });

    expect(Math.abs((row.startedAt?.getTime() ?? 0) - before)).toBeLessThan(
      5_000,
    );
  });

  it('refunds once when two parties fail the same job at the same time', async () => {
    const [job] = await createJobs(1);
    const [claimed] = await claimOwn(1);

    const outcomes = await Promise.all([
      queue.fail(claimed.id, 'failed', 'timed_out'),
      queue.fail(claimed.id, 'failed', 'provider_timeout', claimed.attempt),
    ]);

    expect(outcomes.filter(Boolean)).toHaveLength(1);
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: job.userId },
    });
    expect(user.tryOnCreditsRemaining).toBe(1);
  });

  it('ignores transitions from an attempt that no longer owns the job', async () => {
    await createJobs(1);
    const [first] = await claimOwn(1);
    await queue.release(first);
    const [second] = await claimOwn(1);

    expect(second.attempt).toBe(2);
    expect(await queue.retryLater(first)).toBe(false);
    expect(
      await queue.fail(first.id, 'failed', 'provider_timeout', first.attempt),
    ).toBeNull();

    const row = await prisma.tryOnJob.findUniqueOrThrow({
      where: { id: second.id },
    });
    expect(row.status).toBe('processing');
    expect(row.attemptCount).toBe(2);
  });

  it('delays a retried job by its backoff', async () => {
    await createJobs(1);
    const [claimed] = await claimOwn(1);

    expect(await queue.retryLater(claimed)).toBe(true);
    const row = await prisma.tryOnJob.findUniqueOrThrow({
      where: { id: claimed.id },
    });

    expect(row.status).toBe('pending');
    expect(row.startedAt).toBeNull();
    expect(row.runAfter.getTime()).toBeGreaterThan(Date.now() + 10_000);
    expect(await claimOwn(1)).toEqual([]);
  });

  it('finds expired leases and overdue jobs', async () => {
    const [job] = await createJobs(1);
    await claimOwn(1);
    await prisma.tryOnJob.update({
      where: { id: job.id },
      data: {
        startedAt: new Date(Date.now() - 6 * 60 * 1000),
        createdAt: new Date(Date.now() - 16 * 60 * 1000),
      },
    });

    const leases = await queue.findExpiredLeases();
    const overdue = await queue.findOverdue(new Date(), {
      userId: job.userId,
      jobId: job.id,
    });

    expect(leases.map((row) => row.id)).toContain(job.id);
    expect(overdue).toEqual([{ id: job.id }]);
  });
});

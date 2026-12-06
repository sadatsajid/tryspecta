import { Injectable } from '@nestjs/common';
import type { TryOnFailureCode } from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';
import { TRY_ON_FAILURE_MESSAGES } from './try-on.errors';

/** Attempts per job, counting the first. Only temporary failures retry. */
export const TRY_ON_JOB_MAX_ATTEMPTS = 3;
/** Wait before attempt 2 and attempt 3. */
const RETRY_BACKOFF_MS = [15_000, 60_000];
/**
 * A `processing` attempt older than this is presumed dead (worker crashed or
 * was killed) and is retried. Longer than the slowest legitimate attempt:
 * asset fetch, generation and check, twice under `enforce`.
 */
const TRY_ON_JOB_LEASE_MS = 5 * 60 * 1000;
/** A job not finished this long after it was created fails and is refunded. */
const TRY_ON_JOB_DEADLINE_MS = 15 * 60 * 1000;
const MAINTENANCE_BATCH_SIZE = 50;

export interface ClaimedTryOnJob {
  id: string;
  /** The claim's attempt number. Every later transition must match it. */
  attempt: number;
}

interface StuckTryOnJob {
  id: string;
  attemptCount: number;
}

/**
 * State transitions of the try-on job table, which doubles as the job queue.
 * Every transition is a conditional update, so a worker, the maintenance
 * sweep and a late attempt can race without double processing or refunds.
 */
@Injectable()
export class TryOnJobQueue {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Claims up to `limit` due jobs. `SKIP LOCKED` lets several workers claim
   * concurrently without blocking on or double-claiming the same rows.
   */
  async claim(limit: number): Promise<ClaimedTryOnJob[]> {
    if (limit <= 0) {
      return [];
    }

    // Prisma stores DateTime as UTC in `timestamp without time zone`. Passing
    // epoch milliseconds and converting in SQL keeps the comparison correct
    // whatever the database session's time zone is.
    const nowMs = Date.now();
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; attemptCount: number }>
    >`
      UPDATE "TryOnJob"
      SET "status" = 'processing',
          "startedAt" = to_timestamp(${nowMs}::double precision / 1000) AT TIME ZONE 'UTC',
          "attemptCount" = "attemptCount" + 1
      WHERE "id" IN (
        SELECT "id" FROM "TryOnJob"
        WHERE "status" = 'pending'
          AND "runAfter" <= to_timestamp(${nowMs}::double precision / 1000) AT TIME ZONE 'UTC'
        ORDER BY "runAfter", "createdAt"
        LIMIT ${limit}::integer
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "attemptCount"
    `;

    return rows.map((row) => ({ id: row.id, attempt: row.attemptCount }));
  }

  /**
   * Puts a failed attempt back in the queue after its backoff. Returns false
   * if the attempt no longer owns the job.
   */
  async retryLater(job: ClaimedTryOnJob): Promise<boolean> {
    const backoffMs =
      RETRY_BACKOFF_MS[Math.min(job.attempt, RETRY_BACKOFF_MS.length) - 1] ?? 0;
    return this.requeue(job, new Date(Date.now() + backoffMs));
  }

  /** Hands an unfinished attempt back immediately, for example on shutdown. */
  release(job: ClaimedTryOnJob): Promise<boolean> {
    return this.requeue(job, new Date());
  }

  /**
   * Fails a job and refunds its credit, exactly once. With `attempt`, only
   * that attempt may fail it. Returns the job's raw upload key to clean up, or
   * null if the job was already finished.
   */
  async fail(
    jobId: string,
    status: 'failed' | 'rejected',
    failureCode: TryOnFailureCode,
    attempt?: number,
  ): Promise<{ sourceObjectKey: string | null } | null> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.tryOnJob.updateMany({
        where: {
          id: jobId,
          status: { in: ['pending', 'processing'] },
          ...(attempt === undefined ? {} : { attemptCount: attempt }),
        },
        data: {
          status,
          failureCode,
          failureReason: TRY_ON_FAILURE_MESSAGES[failureCode],
          completedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        return null;
      }

      const job = await tx.tryOnJob.findUniqueOrThrow({
        where: { id: jobId },
        select: { userId: true, sourceObjectKey: true },
      });
      await tx.user.update({
        where: { id: job.userId },
        data: { tryOnCreditsRemaining: { increment: 1 } },
      });

      return { sourceObjectKey: job.sourceObjectKey };
    });
  }

  /** Attempts that have held their job longer than the lease. */
  findExpiredLeases(now = new Date()): Promise<StuckTryOnJob[]> {
    return this.prisma.tryOnJob.findMany({
      where: {
        status: 'processing',
        startedAt: { lt: new Date(now.getTime() - TRY_ON_JOB_LEASE_MS) },
      },
      select: { id: true, attemptCount: true },
      take: MAINTENANCE_BATCH_SIZE,
    });
  }

  /** Unfinished jobs past the deadline, optionally one user's job only. */
  findOverdue(
    now = new Date(),
    scope?: { userId: string; jobId: string },
  ): Promise<Array<{ id: string }>> {
    return this.prisma.tryOnJob.findMany({
      where: {
        ...(scope ? { id: scope.jobId, userId: scope.userId } : {}),
        status: { in: ['pending', 'processing'] },
        createdAt: { lt: new Date(now.getTime() - TRY_ON_JOB_DEADLINE_MS) },
      },
      select: { id: true },
      take: MAINTENANCE_BATCH_SIZE,
    });
  }

  private async requeue(
    job: ClaimedTryOnJob,
    runAfter: Date,
  ): Promise<boolean> {
    const updated = await this.prisma.tryOnJob.updateMany({
      where: { id: job.id, status: 'processing', attemptCount: job.attempt },
      data: { status: 'pending', startedAt: null, runAfter },
    });
    return updated.count === 1;
  }
}

import { BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';
import { readWorkerConcurrency } from '../../config/try-on-env';
import { TryOnJobQueue, type ClaimedTryOnJob } from './try-on-job.queue';
import { TryOnService } from './try-on.service';

const POLL_INTERVAL_MS = 1_000;
const MAINTENANCE_INTERVAL_MS = 30_000;
/**
 * How long shutdown waits for running attempts. Kept under common platform
 * grace periods (about 30 s); attempts still running are handed back to the
 * queue so another worker retries them right away.
 */
const SHUTDOWN_DRAIN_MS = 25_000;

/**
 * Polls the job table and runs claimed jobs, up to a fixed concurrency per
 * process. Safe to run in several processes at once.
 */
@Injectable()
export class TryOnWorker implements BeforeApplicationShutdown {
  private readonly logger = new Logger(TryOnWorker.name);
  private readonly concurrency = readWorkerConcurrency();
  private readonly running = new Map<
    string,
    {
      job: ClaimedTryOnJob;
      done: Promise<void>;
    }
  >();
  private pollTimer: NodeJS.Timeout | null = null;
  private maintenanceTimer: NodeJS.Timeout | null = null;
  private started = false;
  private polling = false;
  private stopping = false;

  constructor(
    private readonly queue: TryOnJobQueue,
    private readonly tryOnService: TryOnService,
  ) {}

  start(): void {
    if (this.started) {
      return;
    }

    this.started = true;
    this.logger.log(`Try-on worker started (concurrency ${this.concurrency})`);
    this.schedulePoll(0);
    this.scheduleMaintenance(0);
  }

  /**
   * Stops claiming, waits up to `drainMs` for running attempts, then hands
   * any that are still running back to the queue.
   */
  async stop(drainMs = SHUTDOWN_DRAIN_MS): Promise<void> {
    if (!this.started || this.stopping) {
      return;
    }

    this.stopping = true;
    for (const timer of [this.pollTimer, this.maintenanceTimer]) {
      if (timer) {
        clearTimeout(timer);
      }
    }

    let drainTimer: NodeJS.Timeout | undefined;
    await Promise.race([
      Promise.allSettled([...this.running.values()].map((run) => run.done)),
      new Promise<void>((resolve) => {
        drainTimer = setTimeout(resolve, drainMs);
      }),
    ]);
    clearTimeout(drainTimer);

    for (const { job } of this.running.values()) {
      if (await this.queue.release(job).catch(() => false)) {
        this.logger.warn(
          `Released try-on job ${job.id} attempt ${job.attempt} on shutdown`,
        );
      }
    }

    this.logger.log('Try-on worker stopped');
  }

  /** Runs before the database pool closes (see PrismaService). */
  async beforeApplicationShutdown(): Promise<void> {
    await this.stop();
  }

  /** @internal Exported for tests: one polling round. */
  async poll(): Promise<void> {
    const capacity = this.concurrency - this.running.size;
    if (this.stopping || capacity <= 0) {
      return;
    }

    for (const job of await this.queue.claim(capacity)) {
      const done = this.tryOnService
        .runClaimedJob(job)
        .catch((error: unknown) => {
          // The attempt keeps its lease; recovery retries it after expiry.
          this.logger.error(
            `Try-on job ${job.id} attempt ${job.attempt} crashed outside failure handling`,
            error instanceof Error ? error.stack : String(error),
          );
        })
        .finally(() => {
          this.running.delete(job.id);
          // A slot is free: look for more work now rather than next tick.
          this.schedulePoll(0);
        });
      this.running.set(job.id, { job, done });
    }
  }

  private schedulePoll(delayMs: number): void {
    if (!this.started || this.stopping) {
      return;
    }

    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
    }

    this.pollTimer = setTimeout(() => {
      this.pollTimer = null;
      void this.runPoll();
    }, delayMs);
  }

  /** Never lets two polls overlap, so claims cannot exceed the capacity. */
  private async runPoll(): Promise<void> {
    if (this.polling) {
      return;
    }

    this.polling = true;
    try {
      await this.poll();
    } catch (error) {
      this.logger.error(
        'Claiming try-on jobs failed',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.polling = false;
      this.schedulePoll(POLL_INTERVAL_MS);
    }
  }

  private scheduleMaintenance(delayMs: number): void {
    if (!this.started || this.stopping) {
      return;
    }

    this.maintenanceTimer = setTimeout(() => {
      this.tryOnService
        .recoverStuckJobs()
        .catch((error: unknown) => {
          this.logger.error(
            'Recovering stuck try-on jobs failed',
            error instanceof Error ? error.stack : String(error),
          );
        })
        .finally(() => this.scheduleMaintenance(MAINTENANCE_INTERVAL_MS));
    }, delayMs);
  }
}

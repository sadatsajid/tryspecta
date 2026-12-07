import { Logger } from '@nestjs/common';
import type { ClaimedTryOnJob, TryOnJobQueue } from './try-on-job.queue';
import type { TryOnService } from './try-on.service';
import { TryOnWorker } from './try-on.worker';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function createWorker(concurrency: number) {
  process.env.TRYON_WORKER_CONCURRENCY = String(concurrency);
  const pending: ClaimedTryOnJob[] = Array.from({ length: 5 }, (_, index) => ({
    id: `job-${index}`,
    attempt: 1,
  }));
  const gates = new Map<string, ReturnType<typeof deferred>>();

  const queue = {
    claim: jest.fn((limit: number) =>
      Promise.resolve(pending.splice(0, limit)),
    ),
    release: jest.fn(() => Promise.resolve(true)),
  };
  const service = {
    runClaimedJob: jest.fn((job: ClaimedTryOnJob) => {
      const gate = deferred();
      gates.set(job.id, gate);
      return gate.promise;
    }),
    recoverStuckJobs: jest.fn(() => Promise.resolve()),
  };

  const worker = new TryOnWorker(
    queue as unknown as TryOnJobQueue,
    service as unknown as TryOnService,
  );
  return { worker, queue, service, gates };
}

describe('TryOnWorker', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete process.env.TRYON_WORKER_CONCURRENCY;
    jest.restoreAllMocks();
  });

  it('never runs more jobs than its concurrency', async () => {
    const { worker, queue, service } = createWorker(2);

    await worker.poll();
    await worker.poll();

    expect(queue.claim).toHaveBeenCalledTimes(1);
    expect(queue.claim).toHaveBeenCalledWith(2);
    expect(service.runClaimedJob).toHaveBeenCalledTimes(2);
  });

  it('claims again once a slot frees up', async () => {
    const { worker, queue, gates } = createWorker(1);

    await worker.poll();
    gates.get('job-0')?.resolve();
    await new Promise((resolve) => setImmediate(resolve));
    await worker.poll();

    expect(queue.claim).toHaveBeenLastCalledWith(1);
    expect(queue.claim).toHaveBeenCalledTimes(2);
  });

  it('survives a job that crashes outside its own failure handling', async () => {
    const { worker, service, queue } = createWorker(1);
    service.runClaimedJob.mockRejectedValueOnce(new Error('db down'));

    await worker.poll();
    await new Promise((resolve) => setImmediate(resolve));
    await worker.poll();

    expect(queue.claim).toHaveBeenCalledTimes(2);
  });

  it('on stop, waits for running jobs and releases the ones that outlast the drain', async () => {
    const { worker, queue, gates } = createWorker(2);
    worker.start();
    await worker.poll();

    const stopping = worker.stop(20);
    gates.get('job-0')?.resolve();
    await stopping;

    expect(queue.release).toHaveBeenCalledTimes(1);
    expect(queue.release).toHaveBeenCalledWith({ id: 'job-1', attempt: 1 });

    const claims = queue.claim.mock.calls.length;
    await worker.poll();
    expect(queue.claim).toHaveBeenCalledTimes(claims);
  });
});

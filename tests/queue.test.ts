import { JobQueue } from '../src/queue/jobQueue';
import { wait } from './helpers';

describe('Async Queue', () => {
  let queue: JobQueue;

  beforeEach(() => {
    queue = new JobQueue();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('Queue processes one job at a time', async () => {
    const executionOrder: number[] = [];
    const startTimes: number[] = [];
    const endTimes: number[] = [];

    // Create jobs that take different amounts of time
    const job1 = queue.enqueue(async () => {
      startTimes[0] = Date.now();
      await wait(100);
      executionOrder.push(1);
      endTimes[0] = Date.now();
      return 'job1';
    });

    const job2 = queue.enqueue(async () => {
      startTimes[1] = Date.now();
      await wait(50);
      executionOrder.push(2);
      endTimes[1] = Date.now();
      return 'job2';
    });

    const job3 = queue.enqueue(async () => {
      startTimes[2] = Date.now();
      await wait(30);
      executionOrder.push(3);
      endTimes[2] = Date.now();
      return 'job3';
    });

    const results = await Promise.all([job1, job2, job3]);

    // Verify results
    expect(results).toEqual(['job1', 'job2', 'job3']);

    // Verify execution order (sequential)
    expect(executionOrder).toEqual([1, 2, 3]);

    // Verify that job2 started after job1 ended
    expect(startTimes[1]).toBeGreaterThanOrEqual(endTimes[0] - 10); // Allow small variance
    expect(startTimes[2]).toBeGreaterThanOrEqual(endTimes[1] - 10);
  });

  test('Promise resolve sequencing is correct', async () => {
    const resolveOrder: string[] = [];

    const promise1 = queue.enqueue(async () => {
      await wait(50);
      resolveOrder.push('job1');
      return 'result1';
    });

    const promise2 = queue.enqueue(async () => {
      await wait(30);
      resolveOrder.push('job2');
      return 'result2';
    });

    const promise3 = queue.enqueue(async () => {
      await wait(20);
      resolveOrder.push('job3');
      return 'result3';
    });

    const [result1, result2, result3] = await Promise.all([
      promise1,
      promise2,
      promise3
    ]);

    expect(result1).toBe('result1');
    expect(result2).toBe('result2');
    expect(result3).toBe('result3');

    // Jobs should complete in order
    expect(resolveOrder).toEqual(['job1', 'job2', 'job3']);
  });

  test('Queue handles errors correctly', async () => {
    const errorJob = queue.enqueue(async () => {
      throw new Error('Test error');
    });

    await expect(errorJob).rejects.toThrow('Test error');

    // Queue should continue processing after error
    const nextJob = queue.enqueue(async () => {
      return 'success';
    });

    const result = await nextJob;
    expect(result).toBe('success');
  });

  test('Queue processes jobs sequentially even with different durations', async () => {
    const timestamps: number[] = [];

    const jobs = [
      queue.enqueue(async () => {
        timestamps.push(Date.now());
        await wait(100);
        return 1;
      }),
      queue.enqueue(async () => {
        timestamps.push(Date.now());
        await wait(50);
        return 2;
      }),
      queue.enqueue(async () => {
        timestamps.push(Date.now());
        await wait(25);
        return 3;
      }),
    ];

    await Promise.all(jobs);

    // Verify timestamps are sequential (each starts after previous)
    expect(timestamps.length).toBe(3);
    // The second timestamp should be after the first job completes (~100ms)
    expect(timestamps[1] - timestamps[0]).toBeGreaterThanOrEqual(90);
    expect(timestamps[2] - timestamps[1]).toBeGreaterThanOrEqual(40);
  });
});


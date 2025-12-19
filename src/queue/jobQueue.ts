type Job<T> = () => Promise<T>;

export class JobQueue {
  private queue: Array<{ job: Job<any>; resolve: (value: any) => void; reject: (error: any) => void }> = [];
  private processing: boolean = false;

  async enqueue<T>(job: Job<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ job, resolve, reject });
      this.process();
    });
  }

  private async process(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const { job, resolve, reject } = this.queue.shift()!;
      
      try {
        const result = await job();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    }

    this.processing = false;
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  clear(): void {
    this.queue = [];
  }
}


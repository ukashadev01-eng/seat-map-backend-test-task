import { cleanup } from './helpers';

// Global teardown to clean up intervals
afterAll(async () => {
  cleanup();
  // Give a small delay to ensure cleanup completes
  await new Promise(resolve => setTimeout(resolve, 100));
});


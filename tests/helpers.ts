import { cache } from '../src/cache/cacheInstance';
import { resetMetrics } from '../src/middleware/metrics';
import { resetRateLimiter } from '../src/middleware/rateLimiter';
import { mockUsers } from '../src/mockData';

// Reset all test state
export function resetTestState(): void {
  // Clear cache
  cache.clear();
  
  // Reset metrics
  resetMetrics();
  
  // Reset rate limiter
  resetRateLimiter();
  
  // Reset mock data to initial state
  Object.keys(mockUsers).forEach(key => {
    const id = parseInt(key, 10);
    if (id > 3) {
      delete mockUsers[id];
    }
  });
}

// Cleanup function to stop all intervals and timers
export function cleanup(): void {
  // Stop the cache interval if destroy method exists
  if (typeof (cache as any).destroy === 'function') {
    (cache as any).destroy();
  }
}

// Helper to wait for a specific time
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}


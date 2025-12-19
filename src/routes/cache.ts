import { Router, Request, Response } from 'express';
import { cache } from '../cache/cacheInstance';
import { getAverageResponseTimeMs, resetMetrics } from '../middleware/metrics';

const router = Router();

router.delete('/', (req: Request, res: Response) => {
  cache.clear();
  // Reset metrics after response is sent to avoid counting this request
  res.on('finish', () => {
    resetMetrics();
  });
  res.json({ message: 'Cache cleared and metrics reset' });
});

router.get('/status', (req: Request, res: Response) => {
  const stats = cache.getStats();
  const avgResponseTime = getAverageResponseTimeMs();

  res.json({
    size: stats.size,
    hits: stats.hits,
    misses: stats.misses,
    avgResponseTimeMs: avgResponseTime
  });
});

export default router;


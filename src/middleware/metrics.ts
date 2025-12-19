import { Request, Response, NextFunction } from 'express';

let totalRequests: number = 0;
let totalResponseTime: number = 0;

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    totalRequests++;
    totalResponseTime += responseTime;
  });

  next();
}

export function getAverageResponseTimeMs(): number {
  if (totalRequests === 0) {
    return 0;
  }
  return Math.round((totalResponseTime / totalRequests) * 100) / 100;
}

export function resetMetrics(): void {
  totalRequests = 0;
  totalResponseTime = 0;
}

export function getTotalRequests(): number {
  return totalRequests;
}


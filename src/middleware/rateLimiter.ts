import { Request, Response, NextFunction } from 'express';

interface RequestRecord {
  timestamps: number[];
}

const requestRecords: Map<string, RequestRecord> = new Map();

// 10 requests per 60 seconds
const WINDOW_60S = 60000;
const MAX_REQUESTS_60S = 10;

// 5 requests per 10 seconds
const WINDOW_10S = 10000;
const MAX_REQUESTS_10S = 5;

function getClientIp(req: Request): string {
  return (req.ip || 
          req.socket.remoteAddress || 
          req.headers['x-forwarded-for'] as string || 
          'unknown').split(',')[0].trim();
}

function cleanupOldTimestamps(timestamps: number[], windowMs: number): number[] {
  const now = Date.now();
  return timestamps.filter(ts => now - ts < windowMs);
}

export function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  // Skip rate limiting for status/health endpoints
  if (req.path === '/cache-status' || req.path === '/health') {
    next();
    return;
  }

  const clientIp = getClientIp(req);
  const now = Date.now();

  let record = requestRecords.get(clientIp);
  if (!record) {
    record = { timestamps: [] };
    requestRecords.set(clientIp, record);
  }

  // Cleanup old timestamps
  record.timestamps = cleanupOldTimestamps(record.timestamps, WINDOW_60S);

  // Check both windows
  const requests60s = record.timestamps.filter(ts => now - ts < WINDOW_60S).length;
  const requests10s = record.timestamps.filter(ts => now - ts < WINDOW_10S).length;

  // Check 10-second window first (more restrictive)
  if (requests10s >= MAX_REQUESTS_10S) {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded: 5 requests per 10 seconds'
    });
    return;
  }

  // Then check 60-second window
  if (requests60s >= MAX_REQUESTS_60S) {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded: 10 requests per 60 seconds'
    });
    return;
  }

  // Add current timestamp
  record.timestamps.push(now);
  next();
}

// Export reset function for testing
export function resetRateLimiter(): void {
  requestRecords.clear();
}


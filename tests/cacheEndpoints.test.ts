import request from 'supertest';
import app from '../src/app';
import { cache } from '../src/cache/cacheInstance';
import { getAverageResponseTimeMs, resetMetrics } from '../src/middleware/metrics';
import { resetTestState, wait } from './helpers';

describe('Cache Management Endpoints', () => {
  beforeEach(() => {
    resetTestState();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('DELETE /cache resets cache', async () => {
    // Populate cache
    await request(app).get('/users/1').expect(200);
    await request(app).get('/users/2').expect(200);
    await wait(100);

    // Verify cache has entries
    let stats = cache.getStats();
    expect(stats.size).toBeGreaterThan(0);

    // Delete cache
    const response = await request(app)
      .delete('/cache')
      .expect(200);

    expect(response.body).toMatchObject({
      message: 'Cache cleared and metrics reset'
    });

    // Verify cache is cleared
    stats = cache.getStats();
    expect(stats.size).toBe(0);
    expect(stats.hits).toBe(0);
    expect(stats.misses).toBe(0);
  });

  test('DELETE /cache resets metrics', async () => {
    // Make some requests to generate metrics
    await request(app).get('/users/1').expect(200);
    await request(app).get('/users/2').expect(200);
    await wait(100);

    // Verify metrics exist
    const avgBefore = getAverageResponseTimeMs();
    expect(avgBefore).toBeGreaterThan(0);

    // Delete cache (should reset metrics after response finishes)
    await request(app).delete('/cache').expect(200);
    await wait(50); // Wait for the DELETE request's finish event and metrics reset

    // Verify metrics are reset
    const avgAfter = getAverageResponseTimeMs();
    expect(avgAfter).toBe(0);
  });

  test('GET /cache-status returns stats JSON shape', async () => {
    // Make some requests
    await request(app).get('/users/1').expect(200);
    await request(app).get('/users/1').expect(200); // Hit
    await request(app).get('/users/2').expect(200); // Miss
    await wait(100);

    const response = await request(app)
      .get('/cache-status')
      .expect(200);

    // Verify response shape
    expect(response.body).toHaveProperty('size');
    expect(response.body).toHaveProperty('hits');
    expect(response.body).toHaveProperty('misses');
    expect(response.body).toHaveProperty('avgResponseTimeMs');

    // Verify types
    expect(typeof response.body.size).toBe('number');
    expect(typeof response.body.hits).toBe('number');
    expect(typeof response.body.misses).toBe('number');
    expect(typeof response.body.avgResponseTimeMs).toBe('number');

    // Verify values make sense
    expect(response.body.size).toBeGreaterThanOrEqual(0);
    expect(response.body.hits).toBeGreaterThanOrEqual(0);
    expect(response.body.misses).toBeGreaterThanOrEqual(0);
    expect(response.body.avgResponseTimeMs).toBeGreaterThanOrEqual(0);
  });

  test('After clearing cache, first access should be uncached', async () => {
    // Populate cache
    await request(app).get('/users/1').expect(200);
    await wait(100);

    // Verify it's cached (second call should be a hit)
    await request(app).get('/users/1').expect(200);
    let stats = cache.getStats();
    expect(stats.hits).toBeGreaterThan(0);

    // Clear cache
    await request(app).delete('/cache').expect(200);

    // First access after clear should be uncached (miss)
    await request(app).get('/users/1').expect(200);
    stats = cache.getStats();
    expect(stats.misses).toBeGreaterThan(0);
  });

  test('Cache status reflects current state accurately', async () => {
    // Clear everything first
    await request(app).delete('/cache').expect(200);

    // Check initial status
    let response = await request(app).get('/cache-status').expect(200);
    expect(response.body.size).toBe(0);
    expect(response.body.hits).toBe(0);
    expect(response.body.misses).toBe(0);

    // Make a request (miss)
    await request(app).get('/users/1').expect(200);
    await wait(100);

    response = await request(app).get('/cache-status').expect(200);
    expect(response.body.size).toBe(1);
    expect(response.body.misses).toBe(1);
    expect(response.body.hits).toBe(0);

    // Make another request (hit)
    await request(app).get('/users/1').expect(200);
    await wait(50);

    response = await request(app).get('/cache-status').expect(200);
    expect(response.body.size).toBe(1);
    expect(response.body.misses).toBe(1);
    expect(response.body.hits).toBe(1);
  });
});


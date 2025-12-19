import request from 'supertest';
import app from '../src/app';
import { cache } from '../src/cache/cacheInstance';
import { resetTestState, wait } from './helpers';

describe('API: Caching Behavior', () => {
  beforeEach(() => {
    resetTestState();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('First call to /users/:id is uncached', async () => {
    const response = await request(app)
      .get('/users/1')
      .expect(200);

    expect(response.body).toMatchObject({
      id: 1,
      name: 'John Doe',
      email: 'john@example.com'
    });

    // Cache should have a miss
    const stats = cache.getStats();
    expect(stats.misses).toBe(1);
    expect(stats.hits).toBe(0);
  });

  test('Second call returns almost instantly (cached)', async () => {
    // First call to populate cache
    await request(app).get('/users/1').expect(200);
    
    // Wait a bit to ensure first request completes
    await wait(50);

    const startTime = Date.now();
    const response = await request(app)
      .get('/users/1')
      .expect(200);
    const endTime = Date.now();
    const duration = endTime - startTime;

    expect(response.body).toMatchObject({
      id: 1,
      name: 'John Doe',
      email: 'john@example.com'
    });

    // Should be very fast (cached)
    expect(duration).toBeLessThan(50);

    // Cache should have a hit
    const stats = cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
  });

  test('After TTL expiry, request is uncached again', async () => {
    // First call to populate cache
    await request(app).get('/users/1').expect(200);
    
    // Manually delete the cache entry to simulate expiry
    // (In real scenario, lru-cache handles this automatically)
    const cacheKey = 'user:1';
    cache.delete(cacheKey);

    // Wait a bit
    await wait(50);

    // Request should succeed (uncached after expiry)
    await request(app).get('/users/1').expect(200);
    
    // Should have another miss
    const stats = cache.getStats();
    expect(stats.misses).toBeGreaterThan(1);
  });

  test('Cache stats update correctly (hits, misses, size)', async () => {
    // Initial stats
    let stats = cache.getStats();
    expect(stats.size).toBe(0);
    expect(stats.hits).toBe(0);
    expect(stats.misses).toBe(0);

    // First request (miss)
    await request(app).get('/users/1').expect(200);
    await wait(50);

    stats = cache.getStats();
    expect(stats.size).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hits).toBe(0);

    // Second request (hit)
    await request(app).get('/users/1').expect(200);
    await wait(50);

    stats = cache.getStats();
    expect(stats.size).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hits).toBe(1);

    // Third request for different user (miss)
    await request(app).get('/users/2').expect(200);
    await wait(50);

    stats = cache.getStats();
    expect(stats.size).toBe(2);
    expect(stats.misses).toBe(2);
    expect(stats.hits).toBe(1);
  });
});


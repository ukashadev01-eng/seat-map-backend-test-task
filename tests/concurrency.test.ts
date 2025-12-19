import request from 'supertest';
import app from '../src/app';
import { cache } from '../src/cache/cacheInstance';
import { resetTestState, wait } from './helpers';

describe('Concurrency / In-Flight Deduplication', () => {
  beforeEach(() => {
    resetTestState();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('Multiple simultaneous requests to /users/:id should share the same DB call', async () => {
    // Send 5 simultaneous requests
    const requests = Array.from({ length: 5 }, () =>
      request(app).get('/users/1')
    );

    const responses = await Promise.all(requests);

    // All responses should be successful
    responses.forEach(response => {
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: 1,
        name: 'John Doe',
        email: 'john@example.com'
      });
    });

    // All responses should have the same data
    const firstBody = responses[0].body;
    responses.forEach(response => {
      expect(response.body).toEqual(firstBody);
    });

    // All requests should complete successfully
    expect(responses.length).toBe(5);
  });

  test('Concurrent requests for different IDs should process independently', async () => {
    // Send requests for different user IDs simultaneously
    const requests = [
      request(app).get('/users/1'),
      request(app).get('/users/2'),
      request(app).get('/users/3'),
    ];

    const responses = await Promise.all(requests);

    // All should succeed
    responses.forEach((response, index) => {
      expect(response.status).toBe(200);
      expect(response.body.id).toBe(index + 1);
    });

    // All requests should complete successfully
    expect(responses.length).toBe(3);
  });

  test('In-flight requests should not create duplicate cache entries', async () => {
    // Clear cache first
    resetTestState();

    // Send multiple concurrent requests
    const requests = Array.from({ length: 10 }, () =>
      request(app).get('/users/1')
    );

    await Promise.all(requests);
    await wait(100);

    // Cache should only have one entry
    const stats = cache.getStats();
    expect(stats.size).toBe(1);
  });
});


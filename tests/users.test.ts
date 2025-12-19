import request from 'supertest';
import app from '../src/app';
import { cache } from '../src/cache/cacheInstance';
import { resetTestState, wait } from './helpers';

describe('CRUD: POST + GET', () => {
  beforeEach(() => {
    resetTestState();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('POST creates a new user', async () => {
    const newUser = {
      id: 4,
      name: 'Bob Wilson',
      email: 'bob@example.com'
    };

    const response = await request(app)
      .post('/users')
      .send(newUser)
      .expect(201);

    expect(response.body).toMatchObject(newUser);
  });

  test('GET returns newly created user instantly (cached)', async () => {
    // Create a user
    const newUser = {
      id: 5,
      name: 'Charlie Brown',
      email: 'charlie@example.com'
    };

    await request(app)
      .post('/users')
      .send(newUser)
      .expect(201);

    await wait(50);

    // Get the user - should be cached and fast
    const startTime = Date.now();
    const response = await request(app)
      .get('/users/5')
      .expect(200);
    const endTime = Date.now();
    const duration = endTime - startTime;

    expect(response.body).toMatchObject(newUser);
    // Should be very fast (cached)
    expect(duration).toBeLessThan(50);
  });

  test('Duplicate user POST returns 409', async () => {
    const user = {
      id: 6,
      name: 'David Lee',
      email: 'david@example.com'
    };

    // First creation should succeed
    await request(app)
      .post('/users')
      .send(user)
      .expect(201);

    // Second creation should fail
    const response = await request(app)
      .post('/users')
      .send(user)
      .expect(409);

    expect(response.body).toMatchObject({
      error: 'User with this ID already exists'
    });
  });

  test('POST with missing fields returns 400', async () => {
    const response = await request(app)
      .post('/users')
      .send({ id: 7, name: 'Test User' })
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('Missing required fields');
  });

  test('POST with invalid field types returns 400', async () => {
    const response = await request(app)
      .post('/users')
      .send({
        id: 'invalid',
        name: 'Test User',
        email: 'test@example.com'
      })
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('Invalid field types');
  });

  test('GET with invalid ID returns 400', async () => {
    const response = await request(app)
      .get('/users/invalid')
      .expect(400);

    expect(response.body).toMatchObject({
      error: 'Invalid user ID'
    });
  });

  test('GET with non-existent user returns 404', async () => {
    const response = await request(app)
      .get('/users/999')
      .expect(404);

    expect(response.body).toMatchObject({
      error: 'User not found'
    });
  });

  test('POST then GET workflow works correctly', async () => {
    // Create user
    const newUser = {
      id: 8,
      name: 'Eve Adams',
      email: 'eve@example.com'
    };

    const postResponse = await request(app)
      .post('/users')
      .send(newUser)
      .expect(201);

    expect(postResponse.body).toMatchObject(newUser);

    await wait(50);

    // Get user (should be cached)
    const getResponse = await request(app)
      .get('/users/8')
      .expect(200);

    expect(getResponse.body).toMatchObject(newUser);

    // Verify it's cached
    const stats = cache.getStats();
    expect(stats.hits).toBeGreaterThan(0);
  });
});


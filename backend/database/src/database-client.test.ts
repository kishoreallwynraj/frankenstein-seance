/**
 * Tests for DatabaseClient
 */

import { DatabaseClient } from './database-client';
import { DatabaseConfig } from './types';

// Mock pg module
jest.mock('pg', () => {
  const mockQuery = jest.fn();
  const mockConnect = jest.fn();
  const mockRelease = jest.fn();
  const mockEnd = jest.fn();
  const mockOn = jest.fn();

  const mockClient = {
    query: mockQuery,
    release: mockRelease,
  };

  const mockPool = {
    query: mockQuery,
    connect: mockConnect.mockResolvedValue(mockClient),
    end: mockEnd,
    on: mockOn,
    totalCount: 10,
    idleCount: 5,
    waitingCount: 0,
  };

  return {
    Pool: jest.fn(() => mockPool),
  };
});

describe('DatabaseClient', () => {
  let client: DatabaseClient;
  let config: DatabaseConfig;

  beforeEach(() => {
    config = {
      host: 'localhost',
      port: 5432,
      database: 'test_db',
      user: 'test_user',
      password: 'test_password',
    };

    client = new DatabaseClient(config);
  });

  afterEach(async () => {
    await client.close();
    jest.clearAllMocks();
  });

  describe('connect', () => {
    it('should connect to database successfully', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();
      const mockClient = await mockPool.connect();

      mockClient.query.mockResolvedValueOnce({ rows: [{ now: new Date() }] });

      await client.connect();

      expect(mockClient.query).toHaveBeenCalledWith('SELECT NOW()');
      expect(mockClient.release).toHaveBeenCalled();
      expect(client.isHealthy()).toBe(true);
    });

    it('should handle connection errors', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();

      mockPool.connect.mockRejectedValueOnce(new Error('Connection failed'));

      await expect(client.connect()).rejects.toThrow('Failed to connect to database');
      expect(client.isHealthy()).toBe(false);
    });
  });

  describe('query', () => {
    it('should execute query successfully', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();

      const mockResult = { rows: [{ id: 1, name: 'test' }], rowCount: 1 };
      mockPool.query.mockResolvedValueOnce(mockResult);

      const result = await client.query('SELECT * FROM test WHERE id = $1', [1]);

      expect(result).toEqual(mockResult);
      expect(mockPool.query).toHaveBeenCalledWith('SELECT * FROM test WHERE id = $1', [1]);
    });

    it('should handle query errors', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();

      mockPool.query.mockRejectedValueOnce(new Error('Query failed'));

      await expect(client.query('INVALID SQL')).rejects.toThrow('Query failed');
    });
  });

  describe('transaction', () => {
    it('should execute transaction successfully', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();
      const mockClient = await mockPool.connect();

      mockClient.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 }) // INSERT
        .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // COMMIT

      const result = await client.transaction(async (txClient) => {
        return await txClient.query('INSERT INTO test VALUES ($1)', [1]);
      });

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockClient.release).toHaveBeenCalled();
      expect(result.rows).toEqual([{ id: 1 }]);
    });

    it('should rollback on error', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();
      const mockClient = await mockPool.connect();

      mockClient.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
        .mockRejectedValueOnce(new Error('Insert failed')) // INSERT
        .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // ROLLBACK

      await expect(
        client.transaction(async (txClient) => {
          return await txClient.query('INSERT INTO test VALUES ($1)', [1]);
        })
      ).rejects.toThrow('Insert failed');

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });
  });

  describe('getPoolStats', () => {
    it('should return pool statistics', () => {
      const stats = client.getPoolStats();

      expect(stats).toEqual({
        total: 10,
        idle: 5,
        waiting: 0,
      });
    });
  });

  describe('close', () => {
    it('should close pool connections', async () => {
      const { Pool } = require('pg');
      const mockPool = new Pool();

      await client.close();

      expect(mockPool.end).toHaveBeenCalled();
      expect(client.isHealthy()).toBe(false);
    });
  });
});

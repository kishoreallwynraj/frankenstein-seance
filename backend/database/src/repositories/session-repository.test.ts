/**
 * Tests for SessionRepository
 */

import { SessionRepository } from './session-repository';
import { DatabaseClient } from '../database-client';
import { Session } from '../types';

describe('SessionRepository', () => {
  let repository: SessionRepository;
  let mockDb: jest.Mocked<DatabaseClient>;

  beforeEach(() => {
    mockDb = {
      query: jest.fn(),
    } as any;

    repository = new SessionRepository(mockDb);
  });

  describe('create', () => {
    it('should create a new session', async () => {
      const mockSession: Session = {
        session_id: '123e4567-e89b-12d3-a456-426614174000',
        created_at: new Date(),
        last_accessed: new Date(),
        user_agent: 'Mozilla/5.0',
        ip_address: '192.168.1.1',
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockSession] } as any);

      const result = await repository.create('Mozilla/5.0', '192.168.1.1');

      expect(result).toEqual(mockSession);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO sessions'),
        ['Mozilla/5.0', '192.168.1.1']
      );
    });
  });

  describe('findById', () => {
    it('should find session by ID', async () => {
      const mockSession: Session = {
        session_id: '123e4567-e89b-12d3-a456-426614174000',
        created_at: new Date(),
        last_accessed: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockSession] } as any);

      const result = await repository.findById('123e4567-e89b-12d3-a456-426614174000');

      expect(result).toEqual(mockSession);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );
    });

    it('should return null if session not found', async () => {
      mockDb.query.mockResolvedValueOnce({ rows: [] } as any);

      const result = await repository.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('updateLastAccessed', () => {
    it('should update last accessed timestamp', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 1 } as any);

      await repository.updateLastAccessed('123e4567-e89b-12d3-a456-426614174000');

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE sessions'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );
    });
  });

  describe('delete', () => {
    it('should delete session', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 1 } as any);

      const result = await repository.delete('123e4567-e89b-12d3-a456-426614174000');

      expect(result).toBe(true);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM sessions'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );
    });

    it('should return false if session not found', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 0 } as any);

      const result = await repository.delete('nonexistent');

      expect(result).toBe(false);
    });
  });

  describe('getOrCreate', () => {
    it('should return existing session if found', async () => {
      const mockSession: Session = {
        session_id: '123e4567-e89b-12d3-a456-426614174000',
        created_at: new Date(),
        last_accessed: new Date(),
      };

      mockDb.query
        .mockResolvedValueOnce({ rows: [mockSession] } as any) // findById
        .mockResolvedValueOnce({ rowCount: 1 } as any); // updateLastAccessed

      const result = await repository.getOrCreate('123e4567-e89b-12d3-a456-426614174000');

      expect(result).toEqual(mockSession);
      expect(mockDb.query).toHaveBeenCalledTimes(2);
    });

    it('should create new session if not found', async () => {
      const mockSession: Session = {
        session_id: 'new-session-id',
        created_at: new Date(),
        last_accessed: new Date(),
      };

      mockDb.query
        .mockResolvedValueOnce({ rows: [] } as any) // findById
        .mockResolvedValueOnce({ rows: [mockSession] } as any); // create

      const result = await repository.getOrCreate('nonexistent');

      expect(result).toEqual(mockSession);
      expect(mockDb.query).toHaveBeenCalledTimes(2);
    });

    it('should create new session if no sessionId provided', async () => {
      const mockSession: Session = {
        session_id: 'new-session-id',
        created_at: new Date(),
        last_accessed: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockSession] } as any);

      const result = await repository.getOrCreate();

      expect(result).toEqual(mockSession);
      expect(mockDb.query).toHaveBeenCalledTimes(1);
    });
  });

  describe('getActiveSessions', () => {
    it('should return active sessions', async () => {
      const mockSessions: Session[] = [
        {
          session_id: 'session-1',
          created_at: new Date(),
          last_accessed: new Date(),
        },
        {
          session_id: 'session-2',
          created_at: new Date(),
          last_accessed: new Date(),
        },
      ];

      mockDb.query.mockResolvedValueOnce({ rows: mockSessions } as any);

      const result = await repository.getActiveSessions(10);

      expect(result).toEqual(mockSessions);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('last_accessed > NOW()'),
        [10]
      );
    });
  });

  describe('deleteOldSessions', () => {
    it('should delete old sessions', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 5 } as any);

      const result = await repository.deleteOldSessions();

      expect(result).toBe(5);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('last_accessed < NOW() - INTERVAL')
      );
    });
  });
});

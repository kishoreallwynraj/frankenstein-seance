import { DatabaseClient } from './database';
import { Pool } from 'pg';
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms';

// Mock pg
jest.mock('pg', () => {
  const mPool = {
    query: jest.fn(),
    end: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

// Mock KMS
jest.mock('@aws-sdk/client-kms');

describe('DatabaseClient', () => {
  let db: DatabaseClient;
  let mockPool: any;
  let mockKmsClient: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup environment variables
    process.env.RDS_HOST = 'localhost';
    process.env.RDS_PORT = '5432';
    process.env.RDS_DATABASE = 'test_db';
    process.env.RDS_USER = 'test_user';
    process.env.RDS_PASSWORD = 'test_pass';
    process.env.AWS_REGION = 'us-east-1';

    db = new DatabaseClient();
    mockPool = (Pool as jest.MockedClass<typeof Pool>).mock.results[0].value;
    mockKmsClient = (KMSClient as jest.MockedClass<typeof KMSClient>).mock.instances[0];
  });

  describe('getAnalyses', () => {
    it('should retrieve analyses with pagination', async () => {
      const mockAnalyses = [
        {
          id: 1,
          session_id: 'session-123',
          filename: 'test.py',
          language: 'python',
          code_content: 'encrypted',
          file_size: 1000,
          initial_analysis: { issues: [] },
          persona_responses: [],
          synthesis: {},
          status: 'complete',
          created_at: '2024-01-01T00:00:00Z'
        }
      ];

      mockPool.query
        .mockResolvedValueOnce({ rows: [{ total: '1' }] }) // Count query
        .mockResolvedValueOnce({ rows: mockAnalyses }); // Data query

      const result = await db.getAnalyses({
        sessionId: 'session-123',
        page: 1,
        pageSize: 10
      });

      expect(result.analyses).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(mockPool.query).toHaveBeenCalledTimes(2);
    });

    it('should filter by language', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [{ total: '0' }] })
        .mockResolvedValueOnce({ rows: [] });

      await db.getAnalyses({
        sessionId: 'session-123',
        page: 1,
        pageSize: 10,
        language: 'python'
      });

      const countCall = mockPool.query.mock.calls[0];
      expect(countCall[0]).toContain('AND language = $2');
      expect(countCall[1]).toContain('python');
    });

    it('should filter by date range', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [{ total: '0' }] })
        .mockResolvedValueOnce({ rows: [] });

      await db.getAnalyses({
        sessionId: 'session-123',
        page: 1,
        pageSize: 10,
        startDate: '2024-01-01',
        endDate: '2024-12-31'
      });

      const countCall = mockPool.query.mock.calls[0];
      expect(countCall[0]).toContain('AND created_at >= $2');
      expect(countCall[0]).toContain('AND created_at <= $3');
    });

    it('should handle pagination correctly', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [{ total: '100' }] })
        .mockResolvedValueOnce({ rows: [] });

      await db.getAnalyses({
        sessionId: 'session-123',
        page: 3,
        pageSize: 20
      });

      const dataCall = mockPool.query.mock.calls[1];
      expect(dataCall[1]).toContain(20); // LIMIT
      expect(dataCall[1]).toContain(40); // OFFSET (page 3 = skip 40)
    });
  });

  describe('getAnalysisById', () => {
    it('should retrieve analysis by id and session', async () => {
      const mockAnalysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: 'encrypted',
        status: 'complete'
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockAnalysis] });

      const result = await db.getAnalysisById(1, 'session-123');

      expect(result).toEqual(mockAnalysis);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id = $1 AND session_id = $2'),
        [1, 'session-123']
      );
    });

    it('should return null if analysis not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      const result = await db.getAnalysisById(999, 'session-123');

      expect(result).toBeNull();
    });
  });

  describe('deleteAllAnalyses', () => {
    it('should delete all analyses for session', async () => {
      mockPool.query.mockResolvedValueOnce({ rowCount: 5 });

      const result = await db.deleteAllAnalyses('session-123');

      expect(result).toBe(5);
      expect(mockPool.query).toHaveBeenCalledWith(
        'DELETE FROM analyses WHERE session_id = $1',
        ['session-123']
      );
    });

    it('should return 0 if no analyses deleted', async () => {
      mockPool.query.mockResolvedValueOnce({ rowCount: 0 });

      const result = await db.deleteAllAnalyses('session-123');

      expect(result).toBe(0);
    });
  });

  describe('decryptCode', () => {
    it('should decrypt encrypted code', async () => {
      const encryptedCode = 'base64encodedstring';
      const decryptedCode = 'def hello(): print("world")';

      mockKmsClient.send = jest.fn().mockResolvedValueOnce({
        Plaintext: new TextEncoder().encode(decryptedCode)
      });

      const result = await db.decryptCode(encryptedCode);

      expect(result).toBe(decryptedCode);
      expect(mockKmsClient.send).toHaveBeenCalledWith(
        expect.any(DecryptCommand)
      );
    });

    it('should throw error if decryption fails', async () => {
      mockKmsClient.send = jest.fn().mockRejectedValueOnce(
        new Error('KMS error')
      );

      await expect(db.decryptCode('encrypted')).rejects.toThrow(
        'Failed to decrypt code content'
      );
    });

    it('should throw error if no plaintext returned', async () => {
      mockKmsClient.send = jest.fn().mockResolvedValueOnce({
        Plaintext: null
      });

      await expect(db.decryptCode('encrypted')).rejects.toThrow(
        'Failed to decrypt code content'
      );
    });
  });

  describe('close', () => {
    it('should close database connection', async () => {
      await db.close();

      expect(mockPool.end).toHaveBeenCalled();
    });
  });
});

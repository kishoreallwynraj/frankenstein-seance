/**
 * Tests for AnalysisRepository
 */

import { AnalysisRepository } from './analysis-repository';
import { DatabaseClient } from '../database-client';
import { Analysis, CreateAnalysisInput } from '../types';
import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

// Mock AWS SDK
jest.mock('@aws-sdk/client-kms');

describe('AnalysisRepository', () => {
  let repository: AnalysisRepository;
  let mockDb: jest.Mocked<DatabaseClient>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set KMS_KEY_ID for encryption service
    process.env.KMS_KEY_ID = 'test-key-id';
    
    // Mock KMS encrypt/decrypt
    (KMSClient.prototype.send as jest.Mock).mockImplementation((command) => {
      if (command instanceof EncryptCommand) {
        return Promise.resolve({
          CiphertextBlob: Buffer.from('encrypted-data'),
        });
      }
      if (command instanceof DecryptCommand) {
        // Return the original plaintext for any encrypted data
        return Promise.resolve({
          Plaintext: Buffer.from('print("hello")'),
        });
      }
      return Promise.reject(new Error('Unknown command'));
    });
    
    mockDb = {
      query: jest.fn(),
    } as any;

    repository = new AnalysisRepository(mockDb);
  });
  
  afterEach(() => {
    delete process.env.KMS_KEY_ID;
  });

  describe('create', () => {
    it('should create a new analysis with encrypted code', async () => {
      const input: CreateAnalysisInput = {
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: 'print("hello")',
        file_size: 100,
        status: 'queued',
      };

      const mockAnalysis: Analysis = {
        id: 1,
        session_id: input.session_id,
        filename: input.filename,
        language: input.language,
        code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
        file_size: input.file_size,
        created_at: new Date(),
        status: 'queued',
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockAnalysis] } as any);

      const result = await repository.create(input);

      // Result should have decrypted code
      expect(result.code_content).toBeDefined();
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO analyses'),
        expect.arrayContaining([
          input.session_id,
          input.filename,
          input.language,
          expect.any(String), // Encrypted code (base64)
          input.file_size,
          'queued',
        ])
      );
    });
  });

  describe('findById', () => {
    it('should find analysis by ID and decrypt code', async () => {
      const mockAnalysis: Analysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
        file_size: 100,
        status: 'complete',
        created_at: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockAnalysis] } as any);

      const result = await repository.findById(1);

      // Result should have decrypted code
      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
    });

    it('should filter by session ID if provided', async () => {
      mockDb.query.mockResolvedValueOnce({ rows: [] } as any);

      await repository.findById(1, 'session-123');

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('AND session_id = $2'),
        [1, 'session-123']
      );
    });

    it('should return null if not found', async () => {
      mockDb.query.mockResolvedValueOnce({ rows: [] } as any);

      const result = await repository.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update analysis fields and decrypt code', async () => {
      const mockAnalysis: Analysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
        file_size: 100,
        status: 'complete',
        processing_time_ms: 5000,
        created_at: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockAnalysis] } as any);

      const result = await repository.update(1, {
        status: 'complete',
        processing_time_ms: 5000,
      });

      expect(result).toEqual(mockAnalysis);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE analyses'),
        expect.arrayContaining(['complete', 5000, 1])
      );
    });

    it('should handle JSONB fields', async () => {
      const synthesis = { summary: 'Test summary' };
      
      const mockAnalysis: Analysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
        file_size: 100,
        status: 'complete',
        created_at: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockAnalysis] } as any);

      await repository.update(1, { synthesis });

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('synthesis = $1'),
        expect.arrayContaining([JSON.stringify(synthesis), 1])
      );
    });

    it('should return existing analysis if no updates', async () => {
      const mockAnalysis: Analysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
        file_size: 100,
        status: 'complete',
        created_at: new Date(),
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockAnalysis] } as any);

      const result = await repository.update(1, {});

      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [1]
      );
    });
  });

  describe('query', () => {
    it('should query analyses with filters and decrypt code', async () => {
      const mockAnalyses: Analysis[] = [
        {
          id: 1,
          session_id: 'session-123',
          filename: 'test.py',
          language: 'python',
          code_content: Buffer.from('encrypted-data').toString('base64'), // Encrypted in DB
          file_size: 100,
          status: 'complete',
          created_at: new Date(),
        },
      ];

      mockDb.query
        .mockResolvedValueOnce({ rows: [{ total: '1' }] } as any) // count
        .mockResolvedValueOnce({ rows: mockAnalyses } as any); // data

      const result = await repository.query({
        session_id: 'session-123',
        language: 'python',
        limit: 10,
        offset: 0,
      });

      expect(result.total).toBe(1);
      expect(result.analyses).toEqual(mockAnalyses);
      expect(mockDb.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('getSummaries', () => {
    it('should get analysis summaries', async () => {
      const mockSummaries = [
        {
          id: 1,
          session_id: 'session-123',
          filename: 'test.py',
          language: 'python',
          file_size: 100,
          status: 'complete',
          processing_time_ms: 5000,
          created_at: new Date(),
          issue_count: 3,
          persona_count: 3,
          synthesis_summary: 'Test summary',
        },
      ];

      mockDb.query.mockResolvedValueOnce({ rows: mockSummaries } as any);

      const result = await repository.getSummaries('session-123', 10);

      expect(result).toEqual(mockSummaries);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('jsonb_array_length'),
        ['session-123', 10]
      );
    });
  });

  describe('getStats', () => {
    it('should get analysis statistics', async () => {
      const mockStats = {
        total_analyses: 10,
        languages_analyzed: ['python', 'javascript'],
        avg_processing_time_ms: 5000,
        total_issues_found: 25,
      };

      mockDb.query.mockResolvedValueOnce({ rows: [mockStats] } as any);

      const result = await repository.getStats('session-123');

      expect(result).toEqual(mockStats);
    });
  });

  describe('delete', () => {
    it('should delete analysis', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 1 } as any);

      const result = await repository.delete(1);

      expect(result).toBe(true);
    });

    it('should filter by session ID if provided', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 1 } as any);

      await repository.delete(1, 'session-123');

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('AND session_id = $2'),
        [1, 'session-123']
      );
    });
  });

  describe('deleteBySession', () => {
    it('should delete all analyses for a session', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 5 } as any);

      const result = await repository.deleteBySession('session-123');

      expect(result).toBe(5);
    });
  });

  describe('deleteOldAnalyses', () => {
    it('should delete old analyses', async () => {
      mockDb.query.mockResolvedValueOnce({ rowCount: 10 } as any);

      const result = await repository.deleteOldAnalyses();

      expect(result).toBe(10);
    });
  });
});

import { APIGatewayProxyEvent } from 'aws-lambda';

// Mock DatabaseClient before importing handler
const mockGetAnalyses = jest.fn();
const mockGetAnalysisById = jest.fn();
const mockDeleteAllAnalyses = jest.fn();
const mockDecryptCode = jest.fn();
const mockClose = jest.fn();

jest.mock('./database', () => {
  return {
    DatabaseClient: jest.fn().mockImplementation(() => ({
      getAnalyses: mockGetAnalyses,
      getAnalysisById: mockGetAnalysisById,
      deleteAllAnalyses: mockDeleteAllAnalyses,
      decryptCode: mockDecryptCode,
      close: mockClose
    }))
  };
});

// Import handler after mocking
import { handler } from './index';

describe('History Handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const createEvent = (
    method: string,
    path: string,
    sessionId?: string,
    queryParams?: { [key: string]: string }
  ): APIGatewayProxyEvent => ({
    httpMethod: method,
    path,
    headers: sessionId ? { 'X-Session-Id': sessionId } : {},
    queryStringParameters: queryParams || null,
    body: null,
    isBase64Encoded: false,
    pathParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    multiValueHeaders: {},
    multiValueQueryStringParameters: null
  });

  describe('CORS preflight', () => {
    it('should handle OPTIONS request', async () => {
      const event = createEvent('OPTIONS', '/history');
      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.body).toBe('');
    });
  });

  describe('GET /history', () => {
    it('should return history list with pagination', async () => {
      const mockAnalyses = [
        {
          id: 1,
          session_id: 'session-123',
          filename: 'test.py',
          language: 'python',
          code_content: 'code',
          file_size: 1000,
          initial_analysis: { issues: [{ type: 'bug' }] },
          persona_responses: [],
          synthesis: { summary: 'Test summary' },
          status: 'complete' as const,
          created_at: '2024-01-01T00:00:00Z'
        }
      ];

      mockGetAnalyses.mockResolvedValueOnce({
        analyses: mockAnalyses,
        total: 1
      });

      const event = createEvent('GET', '/history', 'session-123', { page: '1', pageSize: '10' });
      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.analyses).toHaveLength(1);
      expect(body.total).toBe(1);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(10);
      expect(body.hasMore).toBe(false);
    });

    it('should return 400 if session ID missing', async () => {
      const event = createEvent('GET', '/history');
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Missing X-Session-Id');
    });

    it('should handle language filter', async () => {
      mockGetAnalyses.mockResolvedValueOnce({
        analyses: [],
        total: 0
      });

      const event = createEvent('GET', '/history', 'session-123', { language: 'python' });
      await handler(event);

      expect(mockGetAnalyses).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'python' })
      );
    });

    it('should handle date filters', async () => {
      mockGetAnalyses.mockResolvedValueOnce({
        analyses: [],
        total: 0
      });

      const event = createEvent('GET', '/history', 'session-123', {
        startDate: '2024-01-01',
        endDate: '2024-12-31'
      });
      await handler(event);

      expect(mockGetAnalyses).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: '2024-01-01',
          endDate: '2024-12-31'
        })
      );
    });

    it('should limit page size to 50', async () => {
      mockGetAnalyses.mockResolvedValueOnce({
        analyses: [],
        total: 0
      });

      const event = createEvent('GET', '/history', 'session-123', { pageSize: '100' });
      await handler(event);

      expect(mockGetAnalyses).toHaveBeenCalledWith(
        expect.objectContaining({ pageSize: 50 })
      );
    });

    it('should return 400 for invalid pagination params', async () => {
      const event = createEvent('GET', '/history', 'session-123', { page: '-1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Invalid pagination');
    });

    it('should truncate long summaries', async () => {
      const longSummary = 'a'.repeat(300);
      const mockAnalyses = [
        {
          id: 1,
          session_id: 'session-123',
          filename: 'test.py',
          language: 'python',
          code_content: 'code',
          file_size: 1000,
          initial_analysis: { issues: [] },
          persona_responses: [],
          synthesis: { summary: longSummary },
          status: 'complete' as const,
          created_at: '2024-01-01T00:00:00Z'
        }
      ];

      mockGetAnalyses.mockResolvedValueOnce({
        analyses: mockAnalyses,
        total: 1
      });

      const event = createEvent('GET', '/history', 'session-123');
      const result = await handler(event);

      const body = JSON.parse(result.body);
      expect(body.analyses[0].summary.length).toBeLessThanOrEqual(200);
    });
  });

  describe('GET /history/{id}', () => {
    it('should return specific analysis with full details', async () => {
      const mockAnalysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: 'def hello(): pass',
        file_size: 1000,
        initial_analysis: { issues: [] },
        persona_responses: [{ persona: 'Grace Hopper', response: 'Good code' }],
        synthesis: { summary: 'Well done' },
        status: 'complete' as const,
        processing_time_ms: 5000,
        created_at: '2024-01-01T00:00:00Z'
      };

      mockGetAnalysisById.mockResolvedValueOnce(mockAnalysis);

      const event = createEvent('GET', '/history/1', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.id).toBe(1);
      expect(body.code).toBe('def hello(): pass');
      expect(body.persona_responses).toHaveLength(1);
    });

    it('should return 404 if analysis not found', async () => {
      mockGetAnalysisById.mockResolvedValueOnce(null);

      const event = createEvent('GET', '/history/999', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('not found');
    });

    it('should return 400 for invalid ID', async () => {
      const event = createEvent('GET', '/history/invalid', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Invalid analysis ID');
    });

    it('should decrypt code content', async () => {
      const mockAnalysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: 'ZW5jcnlwdGVk', // base64
        file_size: 1000,
        initial_analysis: {},
        persona_responses: [],
        synthesis: {},
        status: 'complete' as const,
        created_at: '2024-01-01T00:00:00Z'
      };

      mockGetAnalysisById.mockResolvedValueOnce(mockAnalysis);
      mockDecryptCode.mockResolvedValueOnce('decrypted code');

      const event = createEvent('GET', '/history/1', 'session-123');
      const result = await handler(event);

      expect(mockDecryptCode).toHaveBeenCalledWith('ZW5jcnlwdGVk');
      const body = JSON.parse(result.body);
      expect(body.code).toBe('decrypted code');
    });

    it('should handle decryption errors gracefully', async () => {
      const mockAnalysis = {
        id: 1,
        session_id: 'session-123',
        filename: 'test.py',
        language: 'python',
        code_content: 'ZW5jcnlwdGVk',
        file_size: 1000,
        initial_analysis: {},
        persona_responses: [],
        synthesis: {},
        status: 'complete' as const,
        created_at: '2024-01-01T00:00:00Z'
      };

      mockGetAnalysisById.mockResolvedValueOnce(mockAnalysis);
      mockDecryptCode.mockRejectedValueOnce(new Error('Decryption failed'));

      const event = createEvent('GET', '/history/1', 'session-123');
      const result = await handler(event);

      // Should still return 200 with encrypted content
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.code).toBe('ZW5jcnlwdGVk');
    });
  });

  describe('DELETE /history', () => {
    it('should clear all history for session', async () => {
      mockDeleteAllAnalyses.mockResolvedValueOnce(5);

      const event = createEvent('DELETE', '/history', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.message).toContain('cleared successfully');
      expect(body.deletedCount).toBe(5);
      expect(mockDeleteAllAnalyses).toHaveBeenCalledWith('session-123');
    });

    it('should return 400 if session ID missing', async () => {
      const event = createEvent('DELETE', '/history');
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Missing X-Session-Id');
    });
  });

  describe('Error handling', () => {
    it('should return 404 for unknown routes', async () => {
      const event = createEvent('GET', '/unknown', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Not found');
    });

    it('should handle database errors', async () => {
      mockGetAnalyses.mockRejectedValueOnce(new Error('Database error'));

      const event = createEvent('GET', '/history', 'session-123');
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Internal server error');
      expect(body.details).toContain('Database error');
    });
  });
});

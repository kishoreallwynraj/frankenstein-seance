/**
 * Tests for Orchestrator
 */

import { Orchestrator } from './orchestrator';
import { AnalysisRequest } from './types';

// Mock services
jest.mock('./services/bedrock-client');
jest.mock('./services/database');
jest.mock('./services/polyglot-client');

describe('Orchestrator', () => {
  let orchestrator: Orchestrator;

  const dbConfig = {
    host: 'localhost',
    port: 5432,
    database: 'test',
    user: 'test',
    password: 'test'
  };

  const polyglotConfig = {
    pythonServiceUrl: 'http://localhost:8001',
    nodejsServiceUrl: 'http://localhost:8002',
    rustServiceUrl: 'http://localhost:8003'
  };

  beforeEach(() => {
    orchestrator = new Orchestrator(dbConfig, polyglotConfig);
  });

  afterEach(async () => {
    await orchestrator.close();
  });

  describe('analyze', () => {
    it('should execute complete analysis pipeline', async () => {
      const request: AnalysisRequest = {
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      };

      const code = 'print("hello")';

      // Mock the internal methods
      const bedrockClient = (orchestrator as any).bedrockClient;
      bedrockClient.analyzeCode = jest.fn().mockResolvedValue({
        issues: [],
        summary: 'No issues found'
      });
      bedrockClient.generatePersonaResponse = jest.fn().mockResolvedValue({
        persona: 'Test Persona',
        era: '2020s',
        response: 'Good code'
      });
      bedrockClient.generateSynthesis = jest.fn().mockResolvedValue({
        summary: 'Overall good',
        commonThemes: [],
        uniqueInsights: [],
        recommendations: [],
        finalVerdict: 'Approved'
      });

      const polyglotClient = (orchestrator as any).polyglotClient;
      polyglotClient.analyzeWithAllServices = jest.fn().mockResolvedValue([]);

      const databaseService = (orchestrator as any).databaseService;
      databaseService.storeAnalysis = jest.fn().mockResolvedValue(undefined);

      const result = await orchestrator.analyze(request, code);

      expect(result.analysisId).toBeTruthy();
      expect(result.status).toBe('complete');
      expect(result.sessionId).toBe('test-session');
      expect(bedrockClient.analyzeCode).toHaveBeenCalled();
      expect(databaseService.storeAnalysis).toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      const request: AnalysisRequest = {
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      };

      const bedrockClient = (orchestrator as any).bedrockClient;
      bedrockClient.analyzeCode = jest.fn().mockRejectedValue(new Error('API Error'));

      const databaseService = (orchestrator as any).databaseService;
      databaseService.updateAnalysisStatus = jest.fn().mockResolvedValue(undefined);

      await expect(orchestrator.analyze(request, 'code')).rejects.toThrow('API Error');
      expect(databaseService.updateAnalysisStatus).toHaveBeenCalled();
    });
  });

  describe('getAnalysis', () => {
    it('should retrieve analysis by ID', async () => {
      const mockAnalysis = {
        analysisId: 'test-id',
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        initialAnalysis: { issues: [], summary: '' },
        personaResponses: [],
        polyglotInsights: [],
        synthesis: {
          summary: '',
          commonThemes: [],
          uniqueInsights: [],
          recommendations: [],
          finalVerdict: ''
        },
        status: 'complete' as const,
        processingTimeMs: 1000,
        createdAt: new Date().toISOString()
      };

      const databaseService = (orchestrator as any).databaseService;
      databaseService.getAnalysis = jest.fn().mockResolvedValue(mockAnalysis);

      const result = await orchestrator.getAnalysis('test-id');

      expect(result).toEqual(mockAnalysis);
      expect(databaseService.getAnalysis).toHaveBeenCalledWith('test-id');
    });
  });

  describe('getHistory', () => {
    it('should retrieve analysis history', async () => {
      const mockHistory = [
        {
          analysisId: 'test-id-1',
          sessionId: 'test-session',
          filename: 'test1.py',
          language: 'python',
          initialAnalysis: { issues: [], summary: '' },
          personaResponses: [],
          polyglotInsights: [],
          synthesis: {
            summary: '',
            commonThemes: [],
            uniqueInsights: [],
            recommendations: [],
            finalVerdict: ''
          },
          status: 'complete' as const,
          processingTimeMs: 1000,
          createdAt: new Date().toISOString()
        }
      ];

      const databaseService = (orchestrator as any).databaseService;
      databaseService.getAnalysisHistory = jest.fn().mockResolvedValue(mockHistory);

      const result = await orchestrator.getHistory('test-session', 10);

      expect(result).toEqual(mockHistory);
      expect(databaseService.getAnalysisHistory).toHaveBeenCalledWith('test-session', 10);
    });
  });
});

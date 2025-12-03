/**
 * Tests for Lambda handler
 */

import { APIGatewayProxyEvent } from 'aws-lambda';
import { handler, getAnalysisHandler, getHistoryHandler } from './index';

// Mock orchestrator
jest.mock('./orchestrator');

describe('Lambda Handlers', () => {
  describe('handler', () => {
    it('should handle valid analysis request', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        body: JSON.stringify({
          sessionId: 'test-session',
          filename: 'test.py',
          language: 'python',
          code: 'print("hello")'
        }),
        requestContext: {} as any
      };

      const { Orchestrator } = require('./orchestrator');
      Orchestrator.mockImplementation(() => ({
        analyze: jest.fn().mockResolvedValue({
          analysisId: 'test-id',
          status: 'complete'
        }),
        close: jest.fn().mockResolvedValue(undefined)
      }));

      const result = await handler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.analysisId).toBe('test-id');
    });

    it('should handle OPTIONS request', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'OPTIONS',
        requestContext: {} as any
      };

      const result = await handler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
    });

    it('should return 400 for missing body', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        body: null,
        requestContext: {} as any
      };

      const result = await handler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Missing request body');
    });

    it('should return 400 for missing required fields', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        body: JSON.stringify({
          sessionId: 'test-session'
          // Missing filename and language
        }),
        requestContext: {} as any
      };

      const result = await handler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Missing required fields');
    });

    it('should handle errors gracefully', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        body: JSON.stringify({
          sessionId: 'test-session',
          filename: 'test.py',
          language: 'python',
          code: 'print("hello")'
        }),
        requestContext: {} as any
      };

      const { Orchestrator } = require('./orchestrator');
      Orchestrator.mockImplementation(() => ({
        analyze: jest.fn().mockRejectedValue(new Error('Analysis failed')),
        close: jest.fn().mockResolvedValue(undefined)
      }));

      const result = await handler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Internal server error');
    });
  });

  describe('getAnalysisHandler', () => {
    it('should retrieve analysis by ID', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        pathParameters: { id: 'test-id' },
        requestContext: {} as any
      };

      const { Orchestrator } = require('./orchestrator');
      Orchestrator.mockImplementation(() => ({
        getAnalysis: jest.fn().mockResolvedValue({
          analysisId: 'test-id',
          status: 'complete'
        }),
        close: jest.fn().mockResolvedValue(undefined)
      }));

      const result = await getAnalysisHandler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.analysisId).toBe('test-id');
    });

    it('should return 404 for non-existent analysis', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        pathParameters: { id: 'non-existent' },
        requestContext: {} as any
      };

      const { Orchestrator } = require('./orchestrator');
      Orchestrator.mockImplementation(() => ({
        getAnalysis: jest.fn().mockResolvedValue(null),
        close: jest.fn().mockResolvedValue(undefined)
      }));

      const result = await getAnalysisHandler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(404);
    });
  });

  describe('getHistoryHandler', () => {
    it('should retrieve analysis history', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        queryStringParameters: { sessionId: 'test-session' },
        requestContext: {} as any
      };

      const { Orchestrator } = require('./orchestrator');
      Orchestrator.mockImplementation(() => ({
        getHistory: jest.fn().mockResolvedValue([
          { analysisId: 'test-id-1' },
          { analysisId: 'test-id-2' }
        ]),
        close: jest.fn().mockResolvedValue(undefined)
      }));

      const result = await getHistoryHandler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.analyses).toHaveLength(2);
    });

    it('should return 400 for missing sessionId', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        queryStringParameters: {},
        requestContext: {} as any
      };

      const result = await getHistoryHandler(event as APIGatewayProxyEvent);

      expect(result.statusCode).toBe(400);
    });
  });
});

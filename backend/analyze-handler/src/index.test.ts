/**
 * Tests for analyze handler
 */

import { APIGatewayProxyEvent } from 'aws-lambda';
import { handler } from './index';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { WebSocketService } from './websocket';

// Mock AWS SDK
jest.mock('@aws-sdk/client-sns', () => {
  const mockSend = jest.fn();
  return {
    SNSClient: jest.fn(() => ({
      send: mockSend
    })),
    PublishCommand: jest.fn((params) => params),
    __mockSend: mockSend
  };
});

jest.mock('./websocket');

const mockSend = (require('@aws-sdk/client-sns') as any).__mockSend;
const mockSendMessageToSession = jest.fn();

describe('Analyze Handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mock implementations
    mockSend.mockReset();
    mockSendMessageToSession.mockReset();
    
    // Mock SNS client constructor
    (SNSClient as jest.Mock).mockImplementation(() => ({
      send: mockSend
    }));
    
    // Mock WebSocket service constructor
    (WebSocketService as jest.Mock).mockImplementation(() => ({
      sendMessageToSession: mockSendMessageToSession
    }));
    
    // Set environment variables
    process.env.SNS_TOPIC_ARN = 'arn:aws:sns:us-east-1:123456789012:test-topic';
    process.env.WEBSOCKET_API_ENDPOINT = 'https://test.execute-api.us-east-1.amazonaws.com/prod';
    process.env.CONNECTIONS_TABLE = 'test-connections-table';
  });

  const createEvent = (body: unknown): APIGatewayProxyEvent => ({
    body: JSON.stringify(body),
    headers: {},
    multiValueHeaders: {},
    httpMethod: 'POST',
    isBase64Encoded: false,
    path: '/analyze',
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: ''
  });

  describe('Validation', () => {
    it('should return 400 if body is missing', async () => {
      const event = createEvent(null);
      event.body = null;

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toBe('Missing request body');
    });

    it('should return 400 if sessionId is missing', async () => {
      const event = createEvent({
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toContain('Missing required fields');
    });

    it('should return 400 if filename is missing', async () => {
      const event = createEvent({
        sessionId: 'test-session',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toContain('Missing required fields');
    });

    it('should return 400 if language is missing', async () => {
      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toContain('Missing required fields');
    });

    it('should return 400 if both code and sampleId are missing', async () => {
      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body).error).toContain('Either code or sampleId must be provided');
    });
  });

  describe('OPTIONS request', () => {
    it('should handle OPTIONS request', async () => {
      const event = createEvent({});
      event.httpMethod = 'OPTIONS';

      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      expect(result.body).toBe('');
    });
  });

  describe('Successful request', () => {
    it('should publish to SNS and return 202', async () => {
      mockSend.mockResolvedValue({ MessageId: 'test-message-id' });
      mockSendMessageToSession.mockResolvedValue(undefined);

      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(202);
      
      const body = JSON.parse(result.body);
      expect(body.status).toBe('queued');
      expect(body.sessionId).toBe('test-session');
      expect(body.message).toBe('Analysis queued for processing');
      expect(body.websocketUrl).toContain('wss://');

      // Verify SNS publish was called
      expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
        TopicArn: 'arn:aws:sns:us-east-1:123456789012:test-topic',
        Message: expect.stringContaining('test-session')
      }));

      // Verify WebSocket message was sent
      expect(mockSendMessageToSession).toHaveBeenCalledWith(
        'test-session',
        expect.objectContaining({
          type: 'analysis_queued',
          data: expect.objectContaining({
            message: 'Analysis queued for processing',
            sessionId: 'test-session'
          })
        })
      );
    });

    it('should handle request with sampleId', async () => {
      mockSend.mockResolvedValue({ MessageId: 'test-message-id' });
      mockSendMessageToSession.mockResolvedValue(undefined);

      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        sampleId: 'memory-leak'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(202);
      expect(mockSend).toHaveBeenCalled();
    });

    it('should continue if WebSocket send fails', async () => {
      mockSend.mockResolvedValue({ MessageId: 'test-message-id' });
      mockSendMessageToSession.mockRejectedValue(new Error('WebSocket error'));

      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      // Should still return 202 even if WebSocket fails
      expect(result.statusCode).toBe(202);
    });
  });

  describe('SNS publish failure', () => {
    it('should return 500 if SNS publish fails', async () => {
      mockSend.mockRejectedValue(new Error('SNS error'));
      mockSendMessageToSession.mockResolvedValue(undefined);

      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Failed to queue analysis');

      // Verify error was sent via WebSocket
      expect(mockSendMessageToSession).toHaveBeenCalledWith(
        'test-session',
        expect.objectContaining({
          type: 'error',
          data: expect.objectContaining({
            error: 'Failed to queue analysis'
          })
        })
      );
    });
  });

  describe('CORS headers', () => {
    it('should include CORS headers in response', async () => {
      mockSend.mockResolvedValue({ MessageId: 'test-message-id' });
      mockSendMessageToSession.mockResolvedValue(undefined);

      const event = createEvent({
        sessionId: 'test-session',
        filename: 'test.py',
        language: 'python',
        code: 'print("hello")'
      });

      const result = await handler(event);

      expect(result.headers).toMatchObject({
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      });
    });
  });
});

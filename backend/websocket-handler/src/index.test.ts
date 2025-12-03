/**
 * Tests for WebSocket handlers
 */

import { APIGatewayProxyWebsocketEventV2 } from 'aws-lambda';
import { connectHandler, disconnectHandler, defaultHandler } from './index';
import { ConnectionManager } from './connection-manager';

// Mock ConnectionManager
jest.mock('./connection-manager');

describe('WebSocket Handlers', () => {
  let mockConnectionManager: jest.Mocked<ConnectionManager>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockConnectionManager = new ConnectionManager('test-table') as jest.Mocked<ConnectionManager>;
  });

  describe('connectHandler', () => {
    it('should handle connection successfully', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$connect',
          eventType: 'CONNECT',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any,
        queryStringParameters: {
          sessionId: 'test-session-id'
        }
      };

      mockConnectionManager.addConnection = jest.fn().mockResolvedValue(undefined);

      const result = await connectHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body || '{}')).toEqual({
        message: 'Connected successfully'
      });
    });

    it('should handle connection with default sessionId', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$connect',
          eventType: 'CONNECT',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any
      };

      mockConnectionManager.addConnection = jest.fn().mockResolvedValue(undefined);

      const result = await connectHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
    });

    it('should handle connection errors', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$connect',
          eventType: 'CONNECT',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any,
        queryStringParameters: {
          sessionId: 'test-session-id'
        }
      };

      mockConnectionManager.addConnection = jest.fn().mockRejectedValue(
        new Error('DynamoDB error')
      );

      const result = await connectHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(500);
      expect(JSON.parse(result.body || '{}')).toMatchObject({
        error: 'Failed to connect'
      });
    });
  });

  describe('disconnectHandler', () => {
    it('should handle disconnection successfully', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$disconnect',
          eventType: 'DISCONNECT',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any
      };

      mockConnectionManager.removeConnection = jest.fn().mockResolvedValue(undefined);

      const result = await disconnectHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body || '{}')).toEqual({
        message: 'Disconnected successfully'
      });
    });

    it('should handle disconnection errors', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$disconnect',
          eventType: 'DISCONNECT',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any
      };

      mockConnectionManager.removeConnection = jest.fn().mockRejectedValue(
        new Error('DynamoDB error')
      );

      const result = await disconnectHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(500);
    });
  });

  describe('defaultHandler', () => {
    it('should handle ping message', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$default',
          eventType: 'MESSAGE',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any,
        body: JSON.stringify({ action: 'ping' })
      };

      mockConnectionManager.updateConnectionTTL = jest.fn().mockResolvedValue(undefined);

      const result = await defaultHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body || '{}')).toEqual({ type: 'pong' });
    });

    it('should handle unknown action', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$default',
          eventType: 'MESSAGE',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any,
        body: JSON.stringify({ action: 'unknown' })
      };

      const result = await defaultHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body || '{}')).toEqual({
        message: 'Message received'
      });
    });

    it('should handle empty body', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$default',
          eventType: 'MESSAGE',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any
      };

      const result = await defaultHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(200);
    });

    it('should handle errors', async () => {
      const event: Partial<APIGatewayProxyWebsocketEventV2> = {
        requestContext: {
          connectionId: 'test-connection-id',
          routeKey: '$default',
          eventType: 'MESSAGE',
          domainName: 'test.execute-api.us-east-1.amazonaws.com',
          stage: 'prod'
        } as any,
        body: 'invalid json'
      };

      const result = await defaultHandler(event as APIGatewayProxyWebsocketEventV2);

      expect(result.statusCode).toBe(500);
    });
  });
});

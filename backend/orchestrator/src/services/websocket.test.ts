/**
 * Tests for WebSocket service
 */

import { WebSocketService } from './websocket';
import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
  GoneException
} from '@aws-sdk/client-apigatewaymanagementapi';
import { DynamoDBDocumentClient, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

// Mock AWS SDK clients
jest.mock('@aws-sdk/client-apigatewaymanagementapi');
jest.mock('@aws-sdk/client-dynamodb');
jest.mock('@aws-sdk/lib-dynamodb');

describe('WebSocketService', () => {
  let mockApiGatewayClient: jest.Mocked<ApiGatewayManagementApiClient>;
  let mockDocClient: jest.Mocked<DynamoDBDocumentClient>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock API Gateway Management API client
    const mockSend = jest.fn();
    mockApiGatewayClient = {
      send: mockSend
    } as any;
    
    (ApiGatewayManagementApiClient as jest.Mock).mockImplementation(() => mockApiGatewayClient);

    // Mock DynamoDB Document client
    const mockDocSend = jest.fn();
    mockDocClient = {
      send: mockDocSend
    } as any;
    
    (DynamoDBDocumentClient.from as jest.Mock).mockReturnValue(mockDocClient);

    // Set environment variable
    process.env.CONNECTIONS_TABLE = 'test-connections-table';
  });

  describe('sendMessage', () => {
    it('should send message to specific connection', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({});

      await service.sendMessage({
        type: 'progress',
        data: { message: 'Test message' }
      });

      expect(mockApiGatewayClient.send).toHaveBeenCalledWith(
        expect.any(PostToConnectionCommand)
      );
    });

    it('should handle GoneException and remove connection', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockRejectedValue(new GoneException({ message: 'Gone', $metadata: {} }));
      mockDocClient.send.mockResolvedValue({});

      await service.sendMessage({
        type: 'progress',
        data: { message: 'Test message' }
      });

      expect(mockDocClient.send).toHaveBeenCalledWith(
        expect.any(DeleteCommand)
      );
    });

    it('should skip sending if not configured', async () => {
      const service = new WebSocketService();

      await service.sendMessage({
        type: 'progress',
        data: { message: 'Test message' }
      });

      expect(mockApiGatewayClient.send).not.toHaveBeenCalled();
    });

    it('should handle send errors gracefully', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockRejectedValue(new Error('Network error'));

      // Should not throw
      await expect(service.sendMessage({
        type: 'progress',
        data: { message: 'Test message' }
      })).resolves.not.toThrow();
    });
  });

  describe('sendMessageToSession', () => {
    it('should broadcast message to all session connections', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod'
      );

      // Mock query response with multiple connections
      mockDocClient.send.mockResolvedValue({
        Items: [
          { connectionId: 'conn-1', sessionId: 'session-1' },
          { connectionId: 'conn-2', sessionId: 'session-1' }
        ]
      });

      mockApiGatewayClient.send.mockResolvedValue({});

      await service.sendMessageToSession('session-1', {
        type: 'progress',
        data: { message: 'Broadcast message' }
      });

      expect(mockDocClient.send).toHaveBeenCalledWith(
        expect.any(QueryCommand)
      );
      expect(mockApiGatewayClient.send).toHaveBeenCalledTimes(2);
    });

    it('should handle empty connections list', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod'
      );

      mockDocClient.send.mockResolvedValue({ Items: [] });

      await service.sendMessageToSession('session-1', {
        type: 'progress',
        data: { message: 'Broadcast message' }
      });

      expect(mockApiGatewayClient.send).not.toHaveBeenCalled();
    });

    it('should remove gone connections during broadcast', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod'
      );

      mockDocClient.send
        .mockResolvedValueOnce({
          Items: [
            { connectionId: 'conn-1', sessionId: 'session-1' },
            { connectionId: 'conn-2', sessionId: 'session-1' }
          ]
        })
        .mockResolvedValue({}); // For delete operations

      mockApiGatewayClient.send
        .mockResolvedValueOnce({}) // First connection succeeds
        .mockRejectedValueOnce(new GoneException({ message: 'Gone', $metadata: {} })); // Second connection gone

      await service.sendMessageToSession('session-1', {
        type: 'progress',
        data: { message: 'Broadcast message' }
      });

      // Should have attempted to delete the gone connection
      expect(mockDocClient.send).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            Key: { connectionId: 'conn-2' }
          })
        })
      );
    });

    it('should skip broadcast if not configured', async () => {
      const service = new WebSocketService();

      await service.sendMessageToSession('session-1', {
        type: 'progress',
        data: { message: 'Broadcast message' }
      });

      expect(mockDocClient.send).not.toHaveBeenCalled();
      expect(mockApiGatewayClient.send).not.toHaveBeenCalled();
    });

    it('should handle query errors gracefully', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod'
      );

      mockDocClient.send.mockRejectedValue(new Error('DynamoDB error'));

      // Should not throw
      await expect(service.sendMessageToSession('session-1', {
        type: 'progress',
        data: { message: 'Broadcast message' }
      })).resolves.not.toThrow();
    });
  });

  describe('helper methods', () => {
    it('should send analysis queued message', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendAnalysisQueued('analysis-123');

      expect(mockApiGatewayClient.send).toHaveBeenCalledWith(
        expect.any(PostToConnectionCommand)
      );
    });

    it('should send progress message', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendProgress('Test progress');

      expect(mockApiGatewayClient.send).toHaveBeenCalled();
    });

    it('should send persona response', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendPersonaResponse({
        persona: 'Grace Hopper',
        era: '1960s',
        language: 'COBOL',
        response: 'Test response',
        avatar: '/avatars/grace.png'
      });

      expect(mockApiGatewayClient.send).toHaveBeenCalled();
    });

    it('should send synthesis', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendSynthesis({
        summary: 'Test synthesis',
        recommendations: ['Fix 1', 'Fix 2']
      });

      expect(mockApiGatewayClient.send).toHaveBeenCalled();
    });

    it('should send complete message', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendComplete('analysis-123');

      expect(mockApiGatewayClient.send).toHaveBeenCalled();
    });

    it('should send error message', async () => {
      const service = new WebSocketService(
        'https://test.execute-api.us-east-1.amazonaws.com/prod',
        'test-connection-id'
      );

      mockApiGatewayClient.send.mockResolvedValue({} as any);

      await service.sendError('Test error');

      expect(mockApiGatewayClient.send).toHaveBeenCalled();
    });
  });
});

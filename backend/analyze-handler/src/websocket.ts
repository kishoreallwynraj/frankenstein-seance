/**
 * WebSocket service for sending messages to clients
 */

import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
  GoneException
} from '@aws-sdk/client-apigatewaymanagementapi';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { WebSocketMessage } from './types';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

export class WebSocketService {
  private apiClient: ApiGatewayManagementApiClient | null = null;
  private endpoint: string;

  constructor(endpoint: string) {
    this.endpoint = endpoint;
    if (endpoint) {
      // Convert https:// to wss:// endpoint format for API Gateway Management API
      const apiEndpoint = endpoint.replace('wss://', 'https://');
      this.apiClient = new ApiGatewayManagementApiClient({
        endpoint: apiEndpoint
      });
    }
  }

  /**
   * Send analysis queued message to session
   */
  async sendAnalysisQueued(sessionId: string, analysisId: string): Promise<void> {
    await this.sendMessageToSession(sessionId, {
      type: 'analysis_queued',
      data: {
        analysisId,
        message: 'Analysis has been queued for processing'
      }
    });
  }

  /**
   * Send message to all connections for a session
   */
  async sendMessageToSession(sessionId: string, message: WebSocketMessage): Promise<void> {
    if (!this.apiClient) {
      console.warn('WebSocket API client not initialized');
      return;
    }

    const connectionsTable = process.env.CONNECTIONS_TABLE;
    if (!connectionsTable) {
      console.warn('CONNECTIONS_TABLE environment variable not set');
      return;
    }

    try {
      // Query connections by sessionId
      const queryCommand = new QueryCommand({
        TableName: connectionsTable,
        IndexName: 'sessionId-index',
        KeyConditionExpression: 'sessionId = :sessionId',
        ExpressionAttributeValues: {
          ':sessionId': sessionId
        }
      });

      const result = await docClient.send(queryCommand);
      const connections = result.Items || [];

      console.log(`Found ${connections.length} connections for session ${sessionId}`);

      // Send message to each connection
      const sendPromises = connections.map(async (connection) => {
        try {
          const postCommand = new PostToConnectionCommand({
            ConnectionId: connection.connectionId,
            Data: Buffer.from(JSON.stringify(message))
          });

          await this.apiClient!.send(postCommand);
          console.log(`Sent message to connection ${connection.connectionId}`);
        } catch (error) {
          if (error instanceof GoneException) {
            // Connection is stale, remove it
            console.log(`Connection ${connection.connectionId} is gone, removing from table`);
            await this.removeConnection(connection.connectionId);
          } else {
            console.error(`Failed to send to connection ${connection.connectionId}:`, error);
          }
        }
      });

      await Promise.allSettled(sendPromises);
    } catch (error) {
      console.error('Error sending message to session:', error);
      throw error;
    }
  }

  /**
   * Remove stale connection from DynamoDB
   */
  private async removeConnection(connectionId: string): Promise<void> {
    const connectionsTable = process.env.CONNECTIONS_TABLE;
    if (!connectionsTable) {
      return;
    }

    try {
      const deleteCommand = new DeleteCommand({
        TableName: connectionsTable,
        Key: { connectionId }
      });

      await docClient.send(deleteCommand);
    } catch (error) {
      console.error('Error removing connection:', error);
    }
  }
}

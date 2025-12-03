/**
 * WebSocket service for real-time updates via API Gateway
 */

import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
  GoneException
} from '@aws-sdk/client-apigatewaymanagementapi';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  DeleteCommand
} from '@aws-sdk/lib-dynamodb';
import { WebSocketMessage } from '../types';

interface ConnectionRecord {
  connectionId: string;
  sessionId: string;
  connectedAt: string;
  ttl: number;
}

export class WebSocketService {
  private client: ApiGatewayManagementApiClient | null = null;
  private connectionId: string | null = null;
  private docClient: DynamoDBDocumentClient;
  private connectionsTable: string;

  constructor(endpoint?: string, connectionId?: string) {
    // Initialize API Gateway client if endpoint is provided
    if (endpoint) {
      this.client = new ApiGatewayManagementApiClient({
        endpoint
      });
    }
    
    // Store connectionId if provided (for direct messaging)
    if (connectionId) {
      this.connectionId = connectionId;
    }

    // Initialize DynamoDB client for connection lookups
    const dynamoClient = new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(dynamoClient);
    this.connectionsTable = process.env.CONNECTIONS_TABLE || '';
  }

  /**
   * Send message to a specific WebSocket connection
   */
  async sendMessage(message: WebSocketMessage): Promise<void> {
    if (!this.client || !this.connectionId) {
      console.log('WebSocket not configured, skipping message:', message.type);
      return;
    }

    try {
      const command = new PostToConnectionCommand({
        ConnectionId: this.connectionId,
        Data: JSON.stringify(message)
      });

      await this.client.send(command);
    } catch (error) {
      if (error instanceof GoneException) {
        console.log('Connection gone, removing from table:', this.connectionId);
        await this.removeConnection(this.connectionId);
      } else {
        console.error('Failed to send WebSocket message:', error);
      }
      // Don't throw - continue processing even if WebSocket fails
    }
  }

  /**
   * Send message to all connections for a session
   */
  async sendMessageToSession(sessionId: string, message: WebSocketMessage): Promise<void> {
    if (!this.client) {
      console.log('WebSocket not configured, skipping broadcast');
      return;
    }

    try {
      const connections = await this.getConnectionsBySession(sessionId);
      console.log(`Broadcasting to ${connections.length} connections for session ${sessionId}`);

      const sendPromises = connections.map(async (conn) => {
        try {
          const command = new PostToConnectionCommand({
            ConnectionId: conn.connectionId,
            Data: JSON.stringify(message)
          });

          await this.client!.send(command);
        } catch (error) {
          if (error instanceof GoneException) {
            console.log('Connection gone, removing:', conn.connectionId);
            await this.removeConnection(conn.connectionId);
          } else {
            console.error(`Failed to send to connection ${conn.connectionId}:`, error);
          }
        }
      });

      await Promise.allSettled(sendPromises);
    } catch (error) {
      console.error('Failed to broadcast message:', error);
    }
  }

  /**
   * Get all connections for a session
   */
  private async getConnectionsBySession(sessionId: string): Promise<ConnectionRecord[]> {
    try {
      const result = await this.docClient.send(
        new QueryCommand({
          TableName: this.connectionsTable,
          IndexName: 'sessionId-index',
          KeyConditionExpression: 'sessionId = :sessionId',
          ExpressionAttributeValues: {
            ':sessionId': sessionId
          }
        })
      );

      return (result.Items || []) as ConnectionRecord[];
    } catch (error) {
      console.error('Failed to query connections:', error);
      return [];
    }
  }

  /**
   * Remove stale connection from table
   */
  private async removeConnection(connectionId: string): Promise<void> {
    try {
      await this.docClient.send(
        new DeleteCommand({
          TableName: this.connectionsTable,
          Key: { connectionId }
        })
      );
    } catch (error) {
      console.error('Failed to remove connection:', error);
    }
  }

  /**
   * Send analysis queued message
   */
  async sendAnalysisQueued(analysisId: string): Promise<void> {
    await this.sendMessage({
      type: 'analysis_queued',
      data: { 
        analysisId,
        message: 'Analysis has been queued for processing'
      }
    });
  }

  /**
   * Send progress update
   */
  async sendProgress(message: string): Promise<void> {
    await this.sendMessage({
      type: 'progress',
      data: { message }
    });
  }

  /**
   * Send persona response
   */
  async sendPersonaResponse(persona: any): Promise<void> {
    await this.sendMessage({
      type: 'persona_response',
      data: { persona }
    });
  }

  /**
   * Send polyglot insight
   */
  async sendPolyglotInsight(insight: any): Promise<void> {
    await this.sendMessage({
      type: 'polyglot_insight',
      data: { polyglotInsight: insight }
    });
  }

  /**
   * Send synthesis result
   */
  async sendSynthesis(synthesis: any): Promise<void> {
    await this.sendMessage({
      type: 'synthesis',
      data: { synthesis }
    });
  }

  /**
   * Send completion message
   */
  async sendComplete(analysisId: string): Promise<void> {
    await this.sendMessage({
      type: 'complete',
      data: { analysisId }
    });
  }

  /**
   * Send error message
   */
  async sendError(error: string): Promise<void> {
    await this.sendMessage({
      type: 'error',
      data: { error }
    });
  }
}

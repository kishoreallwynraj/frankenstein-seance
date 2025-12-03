/**
 * WebSocket connection manager using DynamoDB
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  DeleteCommand,
  QueryCommand,
  GetCommand
} from '@aws-sdk/lib-dynamodb';
import { ConnectionRecord } from './types';

export class ConnectionManager {
  private docClient: DynamoDBDocumentClient;
  private tableName: string;

  constructor(tableName: string) {
    const client = new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(client);
    this.tableName = tableName;
  }

  /**
   * Store new connection
   */
  async addConnection(
    connectionId: string,
    sessionId: string
  ): Promise<void> {
    const ttl = Math.floor(Date.now() / 1000) + 7200; // 2 hours

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          connectionId,
          sessionId,
          connectedAt: new Date().toISOString(),
          ttl
        }
      })
    );

    console.log(`Connection added: ${connectionId} for session ${sessionId}`);
  }

  /**
   * Remove connection
   */
  async removeConnection(connectionId: string): Promise<void> {
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { connectionId }
      })
    );

    console.log(`Connection removed: ${connectionId}`);
  }

  /**
   * Get connection by ID
   */
  async getConnection(connectionId: string): Promise<ConnectionRecord | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { connectionId }
      })
    );

    return result.Item as ConnectionRecord | null;
  }

  /**
   * Get all connections for a session
   */
  async getConnectionsBySession(sessionId: string): Promise<ConnectionRecord[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'sessionId-index',
        KeyConditionExpression: 'sessionId = :sessionId',
        ExpressionAttributeValues: {
          ':sessionId': sessionId
        }
      })
    );

    return (result.Items || []) as ConnectionRecord[];
  }

  /**
   * Update connection TTL (keep alive)
   */
  async updateConnectionTTL(connectionId: string): Promise<void> {
    const ttl = Math.floor(Date.now() / 1000) + 7200; // 2 hours

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          connectionId,
          ttl
        }
      })
    );
  }
}
